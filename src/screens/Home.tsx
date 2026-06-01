import { useState } from "react";
import { Link } from "react-router-dom";
import { Info, Sparkles } from "lucide-react";
import { Card, inr, Progress, Reveal, EmptyState } from "../components/ui";
import { C } from "../theme";
import { useFinance } from "../lib/FinanceContext";
import { useAuth } from "../lib/AuthContext";

export default function Home() {
  const { session } = useAuth();
  const f = useFinance();
  const [seeding, setSeeding] = useState(false);
  const seed = async () => { setSeeding(true); await f.seedSample(); setSeeding(false); };

  const name = session?.user?.email?.split("@")[0] ?? "there";
  const updated = f.transactions[0]
    ? new Date(f.transactions[0].txn_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    : null;
  const pct = f.goal.target ? Math.round((f.goal.saved / f.goal.target) * 100) : 0;
  const s = f.summary;

  return (
    <div className="space-y-6">
      <Reveal delay={0}>
        <div className="flex items-center justify-between">
          <h1 className="font-display" style={{ fontSize: 32, fontWeight: 600, lineHeight: 1.1 }}>Hi {name}</h1>
          {updated && (
            <span className="text-xs px-3 py-1 rounded-full" style={{ backgroundColor: C.surface, border: `1px solid ${C.line}`, color: C.muted }}>
              Updated {updated}
            </span>
          )}
        </div>
      </Reveal>

      {!f.loading && !f.hasData && <EmptyState onSeed={seed} seeding={seeding} />}

      {f.hasData && (
        <div className="grid lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <Reveal delay={70}>
              <div className="rounded-[22px] p-6 lg:p-8 relative overflow-hidden" style={{ background: C.emeraldGrad, border: "1px solid rgba(176,131,47,0.35)", color: C.ivory }}>
                <div className="eyebrow flex items-center gap-1" style={{ color: "rgba(251,250,246,0.8)" }}>You can safely spend <Info size={13} /></div>
                <div className="font-display mt-2" style={{ fontSize: "clamp(48px, 6vw, 68px)", fontWeight: 600, lineHeight: 1 }}>
                  {inr(s.safePerDay)}<span style={{ fontSize: 24, fontWeight: 500 }}>/day</span>
                </div>
                <div className="mt-2 text-sm" style={{ color: "rgba(251,250,246,0.82)" }}>
                  ≈ {inr(s.monthLow)}–{inr(s.monthHigh)} discretionary this month
                </div>
              </div>
            </Reveal>

            <Reveal delay={130}>
              <div className="rounded-2xl px-4 py-3 text-sm" style={{ backgroundColor: C.emeraldWash, color: C.ink, border: `1px solid ${C.line}` }}>
                Rent, bills & your {inr(f.goal.target)} savings are set aside ✓
              </div>
            </Reveal>

            {s.leaks.length > 0 && (
              <Reveal delay={190}>
                <Card>
                  <div className="eyebrow mb-3">Where your money's going</div>
                  <div className="space-y-2.5">
                    {s.leaks.map((l) => (
                      <div key={l.label} className="flex justify-between text-sm">
                        <span>{l.label}</span>
                        <span className="font-medium" style={{ color: C.copper }}>{inr(l.amount)}</span>
                      </div>
                    ))}
                  </div>
                  <Link to="/insights" className="text-sm font-semibold mt-4 inline-block" style={{ color: C.emerald }}>See full report →</Link>
                </Card>
              </Reveal>
            )}
          </div>

          <div className="space-y-5">
            <Reveal delay={250}>
              <Card>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-semibold">{f.goal.name}</span>
                  <span className="text-sm" style={{ color: C.muted }}>{pct}%</span>
                </div>
                <Progress pct={pct} color={C.emerald} />
                <div className="text-sm mt-2" style={{ color: C.muted }}>{inr(f.goal.saved)} of {inr(f.goal.target)}</div>
                {f.goal.saved > 0 && <div className="text-sm mt-2" style={{ color: C.emerald }}>You've started — that's the hardest part 🌱</div>}
              </Card>
            </Reveal>

            <Reveal delay={310}>
              <div className="rounded-2xl px-4 py-3 text-sm flex items-center gap-2" style={{ color: C.muted, border: `1px dashed ${C.line}` }}>
                <Sparkles size={16} style={{ color: C.gold }} /> New month? Re-upload your statement to refresh.
              </div>
            </Reveal>
          </div>
        </div>
      )}
    </div>
  );
}
