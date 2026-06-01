import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { ChevronDown, Sparkles, RefreshCw } from "lucide-react";
import { Card, inr, Reveal, EmptyState } from "../components/ui";
import { C } from "../theme";
import { useFinance } from "../lib/FinanceContext";
import { chat } from "../lib/llm";

export default function Insights() {
  const f = useFinance();
  const [seeding, setSeeding] = useState(false);
  const seed = async () => { setSeeding(true); await f.seedSample(); setSeeding(false); };
  const s = f.summary;

  // micro-spend ("second rent"): small UPI expenses under ₹200
  const tiny = f.transactions.filter((t) => t.type === "expense" && t.amount < 200);
  const tinyTotal = tiny.reduce((a, t) => a + t.amount, 0);

  // AI-written insight (NVIDIA NIM via Vite proxy)
  const [insight, setInsight] = useState<string | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);

  const fetchInsight = async () => {
    if (!f.hasData) return;
    if (f.transactions.length < 3) {
      setInsight("Add a few more transactions and I'll write you a proper insight.");
      return;
    }
    setInsightLoading(true);
    try {
      const topCats = s.categoryBreakdown.slice(0, 5).map((c) => `${c.name} ₹${c.amount}`).join(", ");
      // Top 10 expense transactions — gives the LLM REAL merchant context, not just aggregates
      const topTxns = f.transactions
        .filter((t) => t.type === "expense")
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 10)
        .map((t) => `- ${t.label || t.category} ₹${t.amount} (${t.category}, ${t.txn_date})`)
        .join("\n");
      // Confirmations the user just gave — keeps the insight honest with their answers
      const qaBlock = f.qaHistory.length
        ? f.qaHistory.slice(-5).map((qa) => `Q: ${qa.question}\nA: ${qa.answer}`).join("\n\n")
        : "(none yet)";

      const reply = await chat(
        [
          {
            role: "system",
            content:
              "You are FinMate's AI engine. Write ONE honest, caring insight in 2-3 short sentences. " +
              "STRICT RULES: " +
              "(a) Use ONLY the numbers, merchants, categories, and confirmations provided. Do NOT invent any merchant, figure, or category not in the input. " +
              "(b) Any number you mention must appear exactly in the input. " +
              "(c) Reference at least one specific merchant or category from the 'Largest expenses' list. " +
              "(d) If the user confirmed something below, respect that — don't contradict their answer. " +
              "(e) Tone: an honest, supportive friend. Never use 'you overspent' / 'you wasted'. Don't use 'budget' as a scold. " +
              "(f) End with one specific, gentle, grounded suggestion. " +
              "No markdown, no headings.",
          },
          {
            role: "user",
            content:
              `This month's totals:\n` +
              `- Money in: ₹${s.moneyIn}\n` +
              `- Money out: ₹${s.moneyOut}\n` +
              `- Net: ${s.net >= 0 ? "+" : "-"}₹${Math.abs(s.net)}\n` +
              `- Savings goal: ₹${f.goal.target}\n` +
              `- Tiny UPI (<₹200): ${tiny.length} payments totalling ₹${tinyTotal}\n` +
              `\nTop categories: ${topCats}\n` +
              `\nLargest expenses (use these for specifics):\n${topTxns}\n` +
              `\nWhat the user just told me (recent confirmations):\n${qaBlock}\n\n` +
              `Write the insight now, grounded in the data above.`,
          },
        ],
        { temperature: 0.3, max_tokens: 240, timeoutMs: 30_000 }
      );
      setInsight(reply.trim());
    } catch {
      setInsight(null);
    } finally {
      setInsightLoading(false);
    }
  };

  useEffect(() => {
    if (f.hasData) fetchInsight();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.hasData, f.transactions.length, s.moneyIn, s.moneyOut, f.goal.target, f.qaHistory.length]);

  return (
    <div className="space-y-6">
      <Reveal delay={0}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display" style={{ fontSize: 30, fontWeight: 600, lineHeight: 1.15 }}>Your Salary Leak Report</h1>
            <p className="text-sm mt-1" style={{ color: C.muted }}>Based on your transactions</p>
          </div>
          <button className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium" style={{ backgroundColor: C.surface, border: `1px solid ${C.line}`, color: C.ink }}>
            This month <ChevronDown size={16} />
          </button>
        </div>
      </Reveal>

      {!f.loading && !f.hasData && <EmptyState onSeed={seed} seeding={seeding} />}

      {f.hasData && (
        <>
          <Reveal delay={80}>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl p-4" style={{ backgroundColor: C.surface, border: `1px solid ${C.line}` }}>
                <div className="text-xs" style={{ color: C.muted }}>Money in</div>
                <div className="font-display font-semibold text-lg" style={{ color: C.emerald }}>{inr(s.moneyIn)}</div>
              </div>
              <div className="rounded-2xl p-4" style={{ backgroundColor: C.surface, border: `1px solid ${C.line}` }}>
                <div className="text-xs" style={{ color: C.muted }}>Money out</div>
                <div className="font-display font-semibold text-lg" style={{ color: C.copper }}>{inr(s.moneyOut)}</div>
              </div>
              <div className="rounded-2xl p-4" style={{ backgroundColor: s.net >= 0 ? C.emeraldWash : C.copperWash, border: `1px solid ${C.line}` }}>
                <div className="text-xs" style={{ color: C.muted }}>Net</div>
                <div className="font-display font-semibold text-lg" style={{ color: s.net >= 0 ? C.emerald : C.copper }}>
                  {s.net >= 0 ? "+" : "−"}{inr(Math.abs(s.net))}
                </div>
              </div>
            </div>
          </Reveal>

          <div className="grid lg:grid-cols-2 gap-5">
            <Reveal delay={140}>
              <Card>
                <div className="eyebrow mb-2">Spending by category</div>
                <div style={{ height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={s.categoryBreakdown} dataKey="amount" nameKey="name" innerRadius={60} outerRadius={92} paddingAngle={2} stroke="none">
                        {s.categoryBreakdown.map((c) => <Cell key={c.name} fill={c.color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-y-2 gap-x-4 mt-2 text-sm">
                  {s.categoryBreakdown.map((c) => (
                    <div key={c.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: c.color }} />
                        {c.name}
                      </span>
                      <span style={{ color: C.muted }}>{inr(c.amount)}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </Reveal>

            <div className="space-y-5">
              {tiny.length > 0 && (
                <Reveal delay={200}>
                  <div className="rounded-2xl p-5" style={{ backgroundColor: C.copperWash, border: `1px solid ${C.line}` }}>
                    <div className="font-display mb-1" style={{ color: C.copper, fontSize: 18, fontWeight: 600 }}>Your second rent</div>
                    <p className="text-sm" style={{ color: C.ink }}>
                      {tiny.length} tiny UPI payments added up to {inr(tinyTotal)} — easy to miss, easy to trim.
                    </p>
                  </div>
                </Reveal>
              )}

              <Reveal delay={260}>
                <Card>
                  <div className="flex items-center justify-between mb-2">
                    <div className="eyebrow flex items-center gap-1.5"><Sparkles size={13} /> FinMate's read</div>
                    <button onClick={fetchInsight} disabled={insightLoading} aria-label="Refresh insight" style={{ color: C.muted }} className="disabled:opacity-40">
                      <RefreshCw size={15} className={insightLoading ? "animate-spin" : ""} />
                    </button>
                  </div>
                  {insightLoading && !insight && (
                    <p className="text-sm" style={{ color: C.muted }}>Looking at your month…</p>
                  )}
                  {insight && (
                    <p className="text-sm" style={{ color: C.ink, lineHeight: 1.55 }}>{insight}</p>
                  )}
                  {!insight && !insightLoading && (
                    <p className="text-sm" style={{ color: C.muted }}>AI insight unavailable — tap refresh to try again.</p>
                  )}
                  {s.leaks.length > 0 && (
                    <div className="text-xs mt-3" style={{ color: C.muted }}>
                      Biggest leak: <span style={{ color: C.copper }}>{s.leaks[0].label} · {inr(s.leaks[0].amount)}</span>
                    </div>
                  )}
                </Card>
              </Reveal>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
