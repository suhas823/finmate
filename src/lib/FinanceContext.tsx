import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import type { ReactNode } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./AuthContext";
import { chat, extractJsonArray } from "./llm";
import { analyzeStatement, nextQuestion, MAX_QUESTIONS } from "./agent";
import type { FirstQuestion, QA, MemoryEntry } from "./agent";
import { computeSummary, SAMPLE_TXNS, DEFAULT_GOAL } from "../data/finance";
import type { Txn, NewTxn, Goal } from "../data/finance";

type RefineResult = { id: string; category: string; confidence: "high" | "medium" | "low" };
const ALLOWED_CATS = ["Food", "Rent", "Transport", "Subscriptions", "Snacks & Drinks", "Shopping", "Salary", "Freelance", "Unclear UPI", "Other"];

type FinanceCtx = {
  loading: boolean;
  hasData: boolean;
  transactions: Txn[];
  goal: Goal;
  summary: ReturnType<typeof computeSummary>;
  addTransaction: (t: NewTxn) => Promise<void>;
  importTransactions: (txns: NewTxn[]) => Promise<void>;
  importFromFile: (file: File, password?: string) => Promise<{ count: number; firstQuestion: FirstQuestion | null }>;
  refineUncertain: () => Promise<number>;
  seedSample: () => Promise<void>;
  refresh: () => Promise<void>;
  firstQuestion: FirstQuestion | null;
  setFirstQuestion: (q: FirstQuestion | null) => void;
  qaHistory: QA[];
  askedCount: number;
  flowDone: boolean;
  flowLoading: boolean;
  maxQuestions: number;
  answerQuestion: (answer: string) => Promise<void>;
  endFlow: () => void;
  upsertGoal: (name: string, target: number) => Promise<void>;
  deleteAllData: () => Promise<void>;
  memory: MemoryRow[];
  refreshMemory: () => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
};

type MemoryRow = { id: string; key: string; value: string };

const Ctx = createContext<FinanceCtx | null>(null);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user?.id ?? null;
  const [transactions, setTransactions] = useState<Txn[]>([]);
  const [goalRow, setGoalRow] = useState<Goal | null>(null);
  const [loading, setLoading] = useState(true);
  const [firstQuestion, setFirstQuestion] = useState<FirstQuestion | null>(null);
  const [qaHistory, setQaHistory] = useState<QA[]>([]);
  const [askedCount, setAskedCount] = useState(0);
  const [flowDone, setFlowDone] = useState(false);
  const [flowLoading, setFlowLoading] = useState(false);
  const [memory, setMemory] = useState<MemoryRow[]>([]);

  const refresh = useCallback(async () => {
    if (!supabase || !userId) {
      setTransactions([]);
      setGoalRow(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: txns }, { data: goals }] = await Promise.all([
      supabase.from("transactions").select("*").eq("user_id", userId).order("txn_date", { ascending: false }),
      supabase.from("savings_goals").select("*").eq("user_id", userId).limit(1),
    ]);
    setTransactions((txns as Txn[]) ?? []);
    setGoalRow((goals?.[0] as Goal) ?? null);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addTransaction = useCallback(
    async (t: NewTxn) => {
      if (!supabase || !userId) return;
      await supabase.from("transactions").insert({ ...t, user_id: userId });
      await refresh();
    },
    [userId, refresh]
  );

  const importTransactions = useCallback(
    async (txns: NewTxn[]) => {
      if (!supabase || !userId || !txns.length) return;
      await supabase.from("transactions").insert(txns.map((t) => ({ ...t, user_id: userId })));
      await refresh();
    },
    [userId, refresh]
  );

  // Pull the user's past confirmations from user_memory (RAG read).
  // Best-effort: empty array if table doesn't exist or call fails.
  const fetchMemory = useCallback(async (): Promise<MemoryEntry[]> => {
    if (!supabase || !userId) return [];
    try {
      const { data } = await supabase
        .from("user_memory")
        .select("key, value")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(30);
      return (data ?? []).map((r) => ({ question: (r as { key: string }).key, answer: (r as { value: string }).value }));
    } catch {
      return [];
    }
  }, [userId]);

  // Full pipeline: parse (CSV or PDF) → LLM analyze (categorize + first question) → insert.
  const importFromFile = useCallback(
    async (file: File, password?: string) => {
      if (!supabase || !userId) return { count: 0, firstQuestion: null };
      const mem = await fetchMemory();
      const result = await analyzeStatement(file, password, mem);

      // Dedup: skip rows that already exist (same date + amount + label).
      const seen = new Set(transactions.map((t) => `${t.txn_date}|${t.amount}|${(t.label ?? "").toLowerCase()}`));
      const fresh = result.transactions.filter(
        (t) => !seen.has(`${t.txn_date}|${t.amount}|${(t.label ?? "").toLowerCase()}`)
      );
      const inserted = fresh.length;

      if (fresh.length) {
        await supabase.from("transactions").insert(fresh.map((t) => ({ ...t, user_id: userId })));
        await refresh();
      }
      // Reset the QA flow for the new upload
      setQaHistory([]);
      setAskedCount(0);
      setFlowDone(false);
      setFlowLoading(false);
      if (result.firstQuestion) {
        setFirstQuestion(result.firstQuestion);
      } else {
        setFirstQuestion(null);
        setFlowDone(true);
      }
      return { count: inserted, firstQuestion: result.firstQuestion };
    },
    [userId, refresh, fetchMemory, transactions]
  );

  // Loop: user answers current question → store → ask agent for next (or done).
  const answerQuestion = useCallback(async (answer: string) => {
    if (!firstQuestion) return;
    const current = firstQuestion;
    const newHistory: QA[] = [...qaHistory, { question: current.text, answer }];
    const newCount = askedCount + 1;
    setQaHistory(newHistory);
    setAskedCount(newCount);

    // Best-effort persist to user_memory (table may not exist yet — ignore failures)
    if (supabase && userId) {
      try {
        await supabase.from("user_memory").insert({
          user_id: userId,
          kind: "confirmation",
          key: current.text.slice(0, 200),
          value: answer,
        });
      } catch {
        /* table not present — ignore */
      }
    }

    if (newCount >= MAX_QUESTIONS) {
      setFlowDone(true);
      setFirstQuestion(null);
      return;
    }

    setFlowLoading(true);
    try {
      const memory = await fetchMemory();
      const result = await nextQuestion(transactions, newHistory, newCount, memory);

      if (result.updates.length && supabase && userId) {
        for (const u of result.updates) {
          const target = transactions[u.txn_index];
          if (!target || !u.category) continue;
          await supabase
            .from("transactions")
            .update({ category: u.category, confidence: u.confidence ?? "high" })
            .eq("id", target.id)
            .eq("user_id", userId);
        }
        await refresh();
      }

      if (result.done || !result.question) {
        setFlowDone(true);
        setFirstQuestion(null);
      } else {
        setFirstQuestion(result.question);
      }
    } catch {
      setFlowDone(true);
      setFirstQuestion(null);
    } finally {
      setFlowLoading(false);
    }
  }, [firstQuestion, qaHistory, askedCount, transactions, userId, refresh, fetchMemory]);

  const endFlow = useCallback(() => {
    setFlowDone(true);
    setFirstQuestion(null);
    setFlowLoading(false);
  }, []);

  // AI fallback: ask the agent to re-categorise low-confidence / Other / Unclear UPI items.
  // Returns the number of rows updated.
  const refineUncertain = useCallback(async (): Promise<number> => {
    if (!supabase || !userId) return 0;
    const uncertain = transactions.filter(
      (t) => t.confidence !== "high" || t.category === "Other" || t.category === "Unclear UPI"
    );
    if (!uncertain.length) return 0;

    const items = uncertain.map((t) => ({ id: t.id, label: t.label, amount: t.amount, type: t.type }));
    const reply = await chat(
      [
        {
          role: "system",
          content:
            "You categorise Indian bank/UPI transactions. Reply with ONLY a JSON array, no prose, no markdown.",
        },
        {
          role: "user",
          content:
            `Categorise each transaction into one of: ${ALLOWED_CATS.join(", ")}.\n` +
            `Use "high" confidence when the merchant is clear, "medium" when reasonably likely, "low" when truly unclear (then keep category "Unclear UPI" for messy UPI).\n` +
            `Reply ONLY as JSON: [{"id":"...","category":"Food","confidence":"high"}]\n` +
            `Transactions: ${JSON.stringify(items)}`,
        },
      ],
      { temperature: 0.2, max_tokens: 1024 }
    );

    const parsed = extractJsonArray<RefineResult>(reply);
    if (!parsed) return 0;

    let updated = 0;
    for (const u of parsed) {
      if (!u.id || !u.category || !ALLOWED_CATS.includes(u.category)) continue;
      const confidence = ["high", "medium", "low"].includes(u.confidence) ? u.confidence : "medium";
      await supabase
        .from("transactions")
        .update({ category: u.category, confidence })
        .eq("id", u.id)
        .eq("user_id", userId);
      updated++;
    }
    await refresh();
    return updated;
  }, [transactions, userId, refresh]);

  const seedSample = useCallback(async () => {
    if (!supabase || !userId) return;
    await supabase.from("transactions").insert(SAMPLE_TXNS.map((t) => ({ ...t, user_id: userId })));
    await supabase.from("savings_goals").insert({ user_id: userId, name: "Emergency Fund", target: 10000, saved: 4500 });
    await refresh();
  }, [userId, refresh]);

  // Create or update the single savings goal.
  const upsertGoal = useCallback(async (name: string, target: number) => {
    if (!supabase || !userId) return;
    const goalId = (goalRow as (Goal & { id?: string }) | null)?.id;
    if (goalId) {
      await supabase.from("savings_goals").update({ name, target }).eq("id", goalId).eq("user_id", userId);
    } else {
      await supabase.from("savings_goals").insert({ user_id: userId, name, target, saved: 0 });
    }
    await refresh();
  }, [userId, goalRow, refresh]);

  // Wipe all of the user's data (transactions, goal, learned memory).
  const deleteAllData = useCallback(async () => {
    if (!supabase || !userId) return;
    await Promise.all([
      supabase.from("transactions").delete().eq("user_id", userId),
      supabase.from("savings_goals").delete().eq("user_id", userId),
      supabase.from("user_memory").delete().eq("user_id", userId),
    ]);
    setMemory([]);
    setFirstQuestion(null);
    setQaHistory([]);
    setAskedCount(0);
    setFlowDone(false);
    await refresh();
  }, [userId, refresh]);

  // Load the learned-memory rows for display on Profile.
  const refreshMemory = useCallback(async () => {
    if (!supabase || !userId) {
      setMemory([]);
      return;
    }
    try {
      const { data } = await supabase
        .from("user_memory")
        .select("id, key, value")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);
      setMemory((data as MemoryRow[]) ?? []);
    } catch {
      setMemory([]);
    }
  }, [userId]);

  const deleteMemory = useCallback(async (id: string) => {
    if (!supabase || !userId) return;
    await supabase.from("user_memory").delete().eq("id", id).eq("user_id", userId);
    setMemory((m) => m.filter((row) => row.id !== id));
  }, [userId]);

  const goal: Goal = goalRow ?? DEFAULT_GOAL;
  const summary = useMemo(() => computeSummary(transactions, goal), [transactions, goal]);

  return (
    <Ctx.Provider
      value={{
        loading,
        hasData: transactions.length > 0,
        transactions,
        goal,
        summary,
        addTransaction,
        importTransactions,
        importFromFile,
        refineUncertain,
        seedSample,
        refresh,
        firstQuestion,
        setFirstQuestion,
        qaHistory,
        askedCount,
        flowDone,
        flowLoading,
        maxQuestions: MAX_QUESTIONS,
        answerQuestion,
        endFlow,
        upsertGoal,
        deleteAllData,
        memory,
        refreshMemory,
        deleteMemory,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFinance() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useFinance must be used within FinanceProvider");
  return ctx;
}
