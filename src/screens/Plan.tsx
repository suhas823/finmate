import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card, inr, Progress, Reveal, EmptyState } from "../components/ui";
import { C } from "../theme";
import { useFinance } from "../lib/FinanceContext";

export default function Plan() {
  const f = useFinance();
  const [seeding, setSeeding] = useState(false);
  const seed = async () => { setSeeding(true); await f.seedSample(); setSeeding(false); };
  const s = f.summary;
  const pct = f.goal.target ? Math.round((f.goal.saved / f.goal.target) * 100) : 0;

  return (
    <div className="space-y-6">
      <Reveal delay={0}>
        <div>
          <h1 className="font-display" style={{ fontSize: 30, fontWeight: 600, lineHeight: 1.15 }}>Your Plan</h1>
          <p className="text-sm mt-1" style={{ color: C.muted }}>Based on your {inr(f.goal.target)} savings goal</p>
        </div>
      </Reveal>

      {!f.loading && !f.hasData && <EmptyState onSeed={seed} seeding={seeding} />}

      {f.hasData && (
        <>
          <Reveal delay={70}>
            <div className="rounded-[22px] p-6 lg:p-8" style={{ background: C.emeraldGrad, border: "1px solid rgba(176,131,47,0.35)", color: C.ivory }}>
              <div className="eyebrow" style={{ color: "rgba(251,250,246,0.8)" }}>Safe daily spend</div>
              <div className="font-display mt-2" style={{ fontSize: "clamp(44px,5vw,60px)", fontWeight: 600, lineHeight: 1 }}>
                {inr(s.safePerDay)}<span style={{ fontSize: 22, fontWeight: 500 }}>/day</span>
              </div>
            </div>
          </Reveal>

          <div className="grid lg:grid-cols-2 gap-5">
            <Reveal delay={130}>
              <Card>
                <div className="eyebrow mb-4">Category budgets</div>
                <div className="space-y-4">
                  {s.categoryBudgets.map((b) => (
                    <div key={b.name}>
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="font-medium">{b.name}</span>
                        <span style={{ color: C.muted }}>{inr(b.perDay)}/day</span>
                      </div>
                      <Progress pct={b.usedPct} color={b.over ? C.copper : C.emerald} />
                      <div className="text-xs mt-1.5" style={{ color: C.muted }}>
                        {b.over ? "Just above your daily mark — nothing to worry about." : "On track."}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </Reveal>

            <div className="space-y-5">
              <Reveal delay={190}>
                <div className="rounded-2xl px-4 py-3 flex items-center justify-between" style={{ backgroundColor: C.surface, border: `1px solid ${C.line}` }}>
                  <span className="text-sm">What if I spend more?</span>
                  <span className="flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full" style={{ backgroundColor: C.goldSoft, color: C.gold }}>
                    COMING SOON <ChevronDown size={14} />
                  </span>
                </div>
              </Reveal>

              <Reveal delay={250}>
                <Card>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold">{f.goal.name}</span>
                    <span className="text-sm" style={{ color: C.muted }}>{pct}%</span>
                  </div>
                  <Progress pct={pct} color={C.emerald} />
                  <div className="text-sm mt-2" style={{ color: C.muted }}>{inr(f.goal.saved)} of {inr(f.goal.target)}</div>
                  {f.goal.saved > 0 && <div className="text-sm mt-2" style={{ color: C.emerald }}>You've started — that's the hardest part 🌱</div>}
                  <button className="text-sm font-semibold mt-3" style={{ color: C.emerald }}>Edit goal</button>
                </Card>
              </Reveal>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
