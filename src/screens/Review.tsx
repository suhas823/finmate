import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, Sparkles } from "lucide-react";
import { Card, inr, Reveal, EmptyState } from "../components/ui";
import { C } from "../theme";
import { useFinance } from "../lib/FinanceContext";

const dotColor = (c: string) => (c === "high" ? C.emerald : c === "medium" ? C.gold : C.copper);

export default function Review() {
  const f = useFinance();
  const [seeding, setSeeding] = useState(false);
  const [refining, setRefining] = useState(false);
  const [refineMsg, setRefineMsg] = useState<string | null>(null);
  const seed = async () => { setSeeding(true); await f.seedSample(); setSeeding(false); };

  const txns = f.transactions;
  const unclear = txns.filter((t) => t.category === "Unclear UPI");
  const needsEyes = txns.find((t) => t.confidence === "medium");
  const hasUncertain = txns.some((t) => t.confidence !== "high" || t.category === "Other" || t.category === "Unclear UPI");
  const flowVisible = !!f.firstQuestion || f.flowLoading || (f.flowDone && f.askedCount > 0);

  const handleRefine = async () => {
    setRefineMsg(null);
    setRefining(true);
    try {
      const n = await f.refineUncertain();
      setRefineMsg(n > 0 ? `AI re-tagged ${n} transactions ✓` : "Nothing left for the AI to clarify.");
    } catch {
      setRefineMsg("AI couldn't run — check NVIDIA key + dev proxy.");
    } finally {
      setRefining(false);
      setTimeout(() => setRefineMsg(null), 3500);
    }
  };

  return (
    <div className="space-y-6">
      <Reveal delay={0}>
        <div className="flex items-center gap-2">
          <Link to="/insights"><ChevronLeft size={22} /></Link>
          <h1 className="font-display" style={{ fontSize: 28, fontWeight: 600 }}>Your transactions</h1>
        </div>
        <p className="text-sm mt-1" style={{ color: C.muted }}>Tap a category to correct it</p>
      </Reveal>

      {!f.loading && !f.hasData && <EmptyState onSeed={seed} seeding={seeding} />}

      {f.hasData && (
        <div className="grid lg:grid-cols-3 gap-5">
          <div className="space-y-5">
            {hasUncertain && (
              <Reveal delay={40}>
                <div className="rounded-2xl p-4" style={{ backgroundColor: C.surface, border: `1px solid ${C.line}` }}>
                  <div className="text-sm font-semibold mb-2">Some labels look messy.</div>
                  <p className="text-xs mb-3" style={{ color: C.muted }}>
                    Let the AI take another look at the unclear ones — it knows merchants the rules don't.
                  </p>
                  <button
                    onClick={handleRefine}
                    disabled={refining}
                    className="w-full rounded-full py-2 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                    style={{ backgroundColor: C.emerald, color: C.onEmerald }}
                  >
                    <Sparkles size={14} /> {refining ? "Thinking…" : "Let AI re-tag"}
                  </button>
                  {refineMsg && <div className="text-xs mt-2" style={{ color: C.emerald }}>{refineMsg}</div>}
                </div>
              </Reveal>
            )}
            {flowVisible ? (
              <Reveal delay={80}>
                <Card>
                  <div className="flex items-center justify-between mb-2">
                    <div className="eyebrow flex items-center gap-1.5" style={{ color: C.emerald }}>
                      <Sparkles size={12} /> {f.flowDone ? "Quick checks done" : "FinMate noticed a pattern"}
                    </div>
                    <span className="text-xs" style={{ color: C.muted }}>
                      {f.flowDone ? `${f.askedCount} answered` : `Q ${f.askedCount + 1} of up to ${f.maxQuestions}`}
                    </span>
                  </div>

                  {f.flowLoading && (
                    <div className="flex items-center gap-2 text-sm" style={{ color: C.muted }}>
                      <div className="animate-spin rounded-full" style={{ width: 16, height: 16, border: `2px solid ${C.line}`, borderTopColor: C.emerald }} />
                      Looking at your data…
                    </div>
                  )}

                  {!f.flowLoading && f.firstQuestion && (
                    <>
                      <div className="text-sm mb-3" style={{ color: C.ink, lineHeight: 1.5 }}>{f.firstQuestion.text}</div>
                      <div className="flex flex-wrap gap-2">
                        {f.firstQuestion.suggestions.map((s) => (
                          <button key={s} onClick={() => f.answerQuestion(s)} className="rounded-full px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: C.emeraldWash, color: C.emerald }}>
                            {s}
                          </button>
                        ))}
                        <button onClick={() => f.answerQuestion("skip")} className="rounded-full px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: C.surface, color: C.muted, border: `1px solid ${C.line}` }}>
                          Skip
                        </button>
                        <button onClick={f.endFlow} className="rounded-full px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: "transparent", color: C.muted }}>
                          End
                        </button>
                      </div>
                    </>
                  )}

                  {!f.flowLoading && !f.firstQuestion && f.flowDone && (
                    <div className="text-sm" style={{ color: C.ink }}>✓ All set — FinMate's happy with your categorisation.</div>
                  )}
                </Card>
              </Reveal>
            ) : needsEyes ? (
              <Reveal delay={80}>
                <Card>
                  <div className="eyebrow mb-3">A few I wasn't sure about</div>
                  <div className="mb-3">
                    <div className="text-sm font-medium">Is this payment correct?</div>
                    <div className="text-sm" style={{ color: C.muted }}>{needsEyes.label} · {inr(needsEyes.amount)}</div>
                  </div>
                  <div className="flex gap-2">
                    <button className="flex-1 rounded-full py-2 text-sm font-semibold" style={{ backgroundColor: C.emeraldWash, color: C.emerald }}>Yes</button>
                    <button className="flex-1 rounded-full py-2 text-sm font-semibold" style={{ backgroundColor: C.goldSoft, color: C.gold }}>Not sure</button>
                    <button className="flex-1 rounded-full py-2 text-sm font-semibold" style={{ backgroundColor: C.copperWash, color: C.copper }}>No</button>
                  </div>
                </Card>
              </Reveal>
            ) : null}

            {unclear.length > 0 && (
              <Reveal delay={140}>
                <div className="rounded-2xl p-4" style={{ backgroundColor: C.copperWash, border: `1px solid ${C.line}` }}>
                  <div className="text-sm font-medium" style={{ color: C.copper }}>
                    Unclear UPI payments ({unclear.length}) — tap to help me label.
                  </div>
                </div>
              </Reveal>
            )}
          </div>

          <div className="lg:col-span-2">
            <Reveal delay={200}>
              <Card>
                {txns.map((t, i) => (
                  <div key={t.id}>
                    {i > 0 && <div className="h-px" style={{ backgroundColor: C.line }} />}
                    <div className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: dotColor(t.confidence) }} />
                        <div>
                          <div className="text-sm font-medium">{t.label ?? t.category}</div>
                          <div className="text-xs" style={{ color: C.muted }}>{t.category} · {t.txn_date}</div>
                        </div>
                      </div>
                      <span className="text-sm font-medium" style={{ color: t.type === "income" ? C.emerald : C.copper }}>
                        {t.type === "income" ? "+" : "−"}{inr(t.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </Card>
            </Reveal>
          </div>
        </div>
      )}
    </div>
  );
}
