// FinMate AI agent: full-statement analysis + contextual confirmation question.
// Two entry points: analyzePdfText (PDF text → transactions + question)
// and analyzeRawTransactions (already-parsed CSV rows → enrich + question).

import { chat } from "./llm";
import type { NewTxn, Txn } from "../data/finance";
import { parseStatementCsv } from "./parseCsv";
import { extractPdfText } from "./parsePdf";

export type FirstQuestion = {
  text: string;
  suggestions: string[];
  sourcePattern?: string;
};

export type AnalysisResult = {
  transactions: NewTxn[];
  firstQuestion: FirstQuestion | null;
};

export type QA = { question: string; answer: string };
export type CategoryUpdate = { txn_index: number; category?: string; confidence?: "high" | "medium" | "low" };
export type NextQuestionResult = {
  done: boolean;
  question: FirstQuestion | null;
  updates: CategoryUpdate[];
};

// Past confirmations the user has given (persisted across uploads in user_memory).
export type MemoryEntry = { question: string; answer: string };

export const MAX_QUESTIONS = 10;

function memoryBlock(memory: MemoryEntry[] | undefined): string {
  if (!memory || !memory.length) return "(no prior confirmations from this user yet)";
  return memory
    .slice(0, 30) // cap to keep prompt small
    .map((m) => `- Q: "${m.question}" → A: "${m.answer}"`)
    .join("\n");
}

const ALLOWED_CATS = ["Food", "Rent", "Transport", "Subscriptions", "Snacks & Drinks", "Shopping", "Salary", "Freelance", "Unclear UPI", "Other"];

const QUESTION_GUIDANCE = `
The contextual question must:
- Refer to a SPECIFIC pattern in their data with concrete numbers, counts, merchants, or timing.
- Sound like an honest friend asking, not a survey. Warm, brief, one sentence.
- Offer 2-4 short suggested answers.

GOOD examples:
- "After your metro rides, ₹20-40 shows up within 10 minutes — chai, breakfast, or something else?"
- "You paid KAMAL STORES 18 times this month — is that groceries?"
- "₹199 on the 4th every month — is this a subscription you want me to track?"
- "You sent ₹500 to RAMESH KUMAR on the 18th — is this rent, a friend, or something else?"

BAD examples (do NOT do):
- "Is PAYTMQR ₹60 a food expense?" (generic, no pattern)
- "Which of these is most important?" (no specifics)
- Multi-sentence lectures or explanations.
`;

const CATEGORY_RULES = `
Categorization rules:
- Salary credit / payroll → Salary (income, high)
- Swiggy / Zomato / restaurants / cafes → Food
- Uber / Ola / Rapido / Metro / DMRC / IRCTC / cabs → Transport
- Netflix / Spotify / Prime / Hotstar / Jio → Subscriptions
- Amazon / Flipkart / Myntra / Ajio → Shopping
- BigBasket / Blinkit / Zepto / Dmart / kirana / groceries → Food
- Chai / snacks / juice / small UPI vendor → Snacks & Drinks
- PAYTMQR / BHARATPE / person names with no clear merchant → Unclear UPI (low)
- Truly ambiguous → Other (medium)
`;

// Extraction-only prompt — small, focused, runs on the fast 8B model.
const PDF_EXTRACT_SYS = `You extract transactions from Indian bank/UPI PDF statement text.

EXTRACT EVERY ROW. Do not skip, do not summarise. If the statement contains 100 transactions, return 100. Later rows matter as much as earlier ones.

For each row output: date (ISO yyyy-mm-dd; convert dd/mm/yyyy or dd-mm-yyyy), label (≤80 chars, the merchant/narration text), amount (positive number, no currency symbol), type ("expense" or "income").

INCOME vs EXPENSE — read carefully:
- A number in a column labelled "Credit", "Deposit", "CR", "IN", or after a "+" → type = "income".
- In "Debit", "Withdrawal", "DR", "OUT", or after a "-" → type = "expense".
- Salary credit / payroll / refund / interest credit / transfer received → income.
- When a row shows BOTH Dr and Cr columns, only ONE side is non-zero — that side wins.

Skip ONLY: page headers/footers, opening/closing balance, totals/subtotals, page numbers, marketing text.

Reply with VALID JSON only — no prose, no markdown, no code fences:
{"transactions":[{"date":"2026-05-01","label":"SWIGGY","amount":380,"type":"expense"}]}`;

const ANALYZE_SYS = `You analyze Indian bank/UPI transactions.

Given a list of raw transactions (already extracted) AND the user's prior confirmations from earlier sessions, you:
1. Assign each transaction a category (allowed list only) and confidence (high/medium/low).
2. APPLY the user's prior confirmations. If they previously told you "X is groceries" or "Y is a subscription," use that knowledge — don't re-categorise it as Unclear / Other.
3. Notice patterns and write ONE NEW contextual question grounded in a specific pattern (numbers, counts, timing). Do NOT ask about patterns already covered by prior confirmations.

${CATEGORY_RULES}
${QUESTION_GUIDANCE}

Allowed categories ONLY: ${ALLOWED_CATS.join(", ")}.

Reply with VALID JSON only — no prose, no markdown, no code fences:
{"categorized":[{"index":0,"category":"Food","confidence":"high"}],"firstQuestion":{"text":"...","suggestions":["...","..."]}}`;

function extractJsonObject<T>(text: string): T | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]) as T; } catch { return null; }
}

function normalizeDate(s: unknown): string {
  if (typeof s !== "string") return new Date().toISOString().slice(0, 10);
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (dmy) {
    let [, d, mo, y] = dmy;
    if (y.length === 2) y = "20" + y;
    return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return new Date().toISOString().slice(0, 10);
}

const safeCat = (c: unknown): string => (typeof c === "string" && ALLOWED_CATS.includes(c) ? c : "Other");
const safeConf = (c: unknown): "high" | "medium" | "low" => (c === "high" || c === "medium" || c === "low" ? c : "medium");
const safeType = (t: unknown): "income" | "expense" => (t === "income" ? "income" : "expense");

type PdfExtractReply = {
  transactions?: Array<{ date?: unknown; label?: unknown; amount?: unknown; type?: unknown }>;
};

type AnalyzeReply = {
  categorized?: Array<{ index?: number; category?: unknown; confidence?: unknown }>;
  firstQuestion?: FirstQuestion;
};

// Step 1 of the PDF path — fast 8B extraction, no categorisation yet.
async function extractRawFromPdfText(text: string): Promise<NewTxn[]> {
  const MAX_CHARS = 60_000;
  const trimmed = text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) + "\n[... statement truncated; later pages skipped]" : text;

  const reply = await chat(
    [
      { role: "system", content: PDF_EXTRACT_SYS },
      { role: "user", content: `Statement text:\n${trimmed}` },
    ],
    {
      temperature: 0.1,
      max_tokens: 8192,
      // 8B is plenty for pure text-extraction; far faster than 70B so we stay in budget.
      model: "meta/llama-3.1-8b-instruct",
      timeoutMs: 55_000,
    }
  );

  const parsed = extractJsonObject<PdfExtractReply>(reply);
  if (!parsed || !Array.isArray(parsed.transactions)) {
    throw new Error("The AI couldn't structure that PDF — try a different statement, or use a CSV export.");
  }

  return parsed.transactions
    .filter((t) => t && typeof t.amount === "number" && (t.amount as number) > 0)
    .map((t) => ({
      amount: Math.abs(t.amount as number),
      type: safeType(t.type),
      // Placeholder — analyzeRawTransactions will overwrite with the real category.
      category: "Other",
      label: String(t.label ?? "Transaction").slice(0, 80),
      txn_date: normalizeDate(t.date),
      note: null,
      mood: null,
      confidence: "medium" as const,
      source: "statement" as const,
    }));
}

// Two-call pipeline: 8B extracts every row → 70B categorises (using memory) + asks the contextual question.
export async function analyzePdfText(text: string, memory?: MemoryEntry[]): Promise<AnalysisResult> {
  const raw = await extractRawFromPdfText(text);
  if (!raw.length) throw new Error("Couldn't extract any transactions from that PDF.");
  return analyzeRawTransactions(raw, memory);
}

export async function analyzeRawTransactions(raw: NewTxn[], memory?: MemoryEntry[]): Promise<AnalysisResult> {
  if (!raw.length) return { transactions: raw, firstQuestion: null };
  const items = raw.map((t, i) => ({ index: i, date: t.txn_date, label: t.label, amount: t.amount, type: t.type }));
  const reply = await chat(
    [
      { role: "system", content: ANALYZE_SYS },
      {
        role: "user",
        content:
          `Transactions: ${JSON.stringify(items)}\n\n` +
          `Prior confirmations from this user (apply, don't re-ask):\n${memoryBlock(memory)}`,
      },
    ],
    { temperature: 0.1, max_tokens: 6144, timeoutMs: 55_000 }
  );
  const parsed = extractJsonObject<AnalyzeReply>(reply);
  if (!parsed || !Array.isArray(parsed.categorized)) {
    // fall back to whatever categories rule-based parsing gave us
    return { transactions: raw, firstQuestion: null };
  }
  const byIdx = new Map(parsed.categorized.map((c) => [c.index ?? -1, c]));
  const txns: NewTxn[] = raw.map((t, i) => {
    const c = byIdx.get(i);
    return c ? { ...t, category: safeCat(c.category), confidence: safeConf(c.confidence) } : t;
  });
  return { transactions: txns, firstQuestion: parsed.firstQuestion ?? null };
}

// ---------- Iterative confirmation loop (up to 10 questions) ----------

const NEXT_QUESTION_SYS = `You are FinMate's contextual interviewer. The user uploaded a statement; the AI already did a first pass of categorisation. You're walking them through up to ${MAX_QUESTIONS} follow-up questions to improve accuracy.

You receive:
- The current transaction list (each with current category + confidence)
- Q&A history so far in this session (questions YOU asked, answers user gave)
- The user's PRIOR confirmations from earlier sessions (persistent memory)
- The askedCount (how many questions asked so far)

Decide:
1. Is there still MEANINGFUL uncertainty worth asking about? (Low-confidence rows, ambiguous merchants, Unclear UPI, unusual patterns.)
2. If askedCount >= ${MAX_QUESTIONS}, you MUST stop ({"done": true}).
3. If continuing, pick a NEW pattern not covered by prior Q&A AND not already answered in the memory. Write ONE contextual question grounded in specific numbers / counts / timing / merchant names. Provide 2-4 short suggested answers.
4. Apply prior answers (both session Q&A and memory): propose category updates for affected transactions (txn_index = position in the list, 0-based).

${QUESTION_GUIDANCE}

Allowed categories ONLY: ${ALLOWED_CATS.join(", ")}.

When in doubt, prefer DONE — do not ask noisy or repetitive questions, and NEVER ask something the user has already confirmed in memory. Only ask when a clear pattern in the data would meaningfully improve categorisation.

Reply with VALID JSON only, no prose, no markdown:
{"done": false, "question": {"text": "...", "suggestions": ["...", "..."]}, "updates": [{"txn_index": 3, "category": "Food", "confidence": "high"}]}

If done: {"done": true, "question": null, "updates": [...]}.`;

type NextQuestionReply = {
  done?: boolean;
  question?: FirstQuestion | null;
  updates?: Array<{ txn_index?: number; category?: unknown; confidence?: unknown }>;
};

export async function nextQuestion(
  txns: Txn[],
  history: QA[],
  askedCount: number,
  memory?: MemoryEntry[]
): Promise<NextQuestionResult> {
  if (askedCount >= MAX_QUESTIONS) return { done: true, question: null, updates: [] };

  const items = txns.map((t, i) => ({
    index: i,
    date: t.txn_date,
    label: t.label,
    amount: t.amount,
    type: t.type,
    category: t.category,
    confidence: t.confidence,
  }));

  const reply = await chat(
    [
      { role: "system", content: NEXT_QUESTION_SYS },
      {
        role: "user",
        content:
          `Transactions: ${JSON.stringify(items)}\n\n` +
          `Asked this session: ${askedCount} (of max ${MAX_QUESTIONS}).\n` +
          `Q&A this session: ${JSON.stringify(history)}\n\n` +
          `Prior confirmations from earlier sessions (don't re-ask):\n${memoryBlock(memory)}\n\n` +
          `What next?`,
      },
    ],
    { temperature: 0.3, max_tokens: 1024 }
  );

  const parsed = extractJsonObject<NextQuestionReply>(reply);
  if (!parsed) return { done: true, question: null, updates: [] };

  const updates: CategoryUpdate[] = Array.isArray(parsed.updates)
    ? parsed.updates
        .filter((u) => typeof u.txn_index === "number")
        .map((u) => ({
          txn_index: u.txn_index as number,
          category: typeof u.category === "string" && ALLOWED_CATS.includes(u.category) ? u.category : undefined,
          confidence: safeConf(u.confidence),
        }))
    : [];

  return {
    done: !!parsed.done,
    question: parsed.question ?? null,
    updates,
  };
}

// Top-level dispatcher: pick path by file type, return analyzed transactions + first question.
// `memory` is the user's past confirmations (RAG read layer) — applied to categorisation
// so we don't re-ask things the user already taught us.
export async function analyzeStatement(file: File, password?: string, memory?: MemoryEntry[]): Promise<AnalysisResult> {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (isPdf) {
    const text = await extractPdfText(file, password);
    if (!text.trim()) throw new Error("Couldn't read text from that PDF (it might be a scan).");
    return analyzePdfText(text, memory);
  }
  // CSV path: rule-parse first (fast, free), then LLM enriches categories + asks the question
  const raw = await parseStatementCsv(file);
  if (!raw.length) throw new Error("No transactions found in that file.");
  return analyzeRawTransactions(raw, memory);
}
