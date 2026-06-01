import type { ReactNode, CSSProperties } from "react";
import { C } from "../theme";

export function Card({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`card p-5 ${className}`} style={style}>
      {children}
    </div>
  );
}

export function inr(n: number) {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

export function Progress({ pct, color }: { pct: number; color?: string }) {
  return (
    <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--line)" }}>
      <div
        className="h-full rounded-full"
        style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: color ?? "var(--emerald)" }}
      />
    </div>
  );
}

export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div className={`rise ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export function EmptyState({ onSeed, seeding }: { onSeed: () => void; seeding: boolean }) {
  return (
    <div className="card p-8 text-center mt-4">
      <div className="font-display mb-2" style={{ fontSize: 22, fontWeight: 600 }}>Nothing here yet</div>
      <p className="text-sm mb-6 max-w-xs mx-auto" style={{ color: C.muted }}>
        Load some sample data to see FinMate in action — or tap the + button to add a transaction.
      </p>
      <button
        onClick={onSeed}
        disabled={seeding}
        className="rounded-full px-5 py-3 font-semibold disabled:opacity-60"
        style={{ backgroundColor: C.emerald, color: C.onEmerald }}
      >
        {seeding ? "Loading…" : "Load sample data"}
      </button>
    </div>
  );
}
