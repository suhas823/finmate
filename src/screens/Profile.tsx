import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Upload, ChevronRight, Trash2, LogOut } from "lucide-react";
import { Card, inr, Reveal } from "../components/ui";
import { C } from "../theme";
import { useAuth } from "../lib/AuthContext";
import { useFinance } from "../lib/FinanceContext";

export default function Profile() {
  const { session, signOut } = useAuth();
  const f = useFinance();
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const email = session?.user?.email ?? "you@email.com";
  const name = email.split("@")[0];

  const total = f.transactions.length;
  const identified = total ? Math.round((f.transactions.filter((t) => t.confidence === "high").length / total) * 100) : 0;
  const latest = f.transactions[0]
    ? new Date(f.transactions[0].txn_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    : null;

  const handleLogout = async () => {
    await signOut();
    nav("/");
  };

  const handleFile = async (file: File) => {
    setErr(null);
    setDone(null);
    setBusy(true);
    try {
      const { count } = await f.importFromFile(file);
      if (!count) throw new Error("No transactions found in that file.");
      setDone(`Imported ${count} transactions ✓`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't read that file.");
    }
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <Reveal delay={0}>
        <h1 className="font-display" style={{ fontSize: 30, fontWeight: 600 }}>Profile</h1>
      </Reveal>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="space-y-5">
          <Reveal delay={70}>
            <Card className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center font-display font-semibold" style={{ backgroundColor: C.emerald, color: C.onEmerald, fontSize: 20 }}>
                {name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="font-semibold">{name}</div>
                <div className="text-sm" style={{ color: C.muted }}>{email}</div>
              </div>
            </Card>
          </Reveal>

          <Reveal delay={130}>
            <Card>
              <div className="text-sm mb-3" style={{ color: C.muted }}>
                {latest ? `Last statement: up to ${latest} · ~${identified}% identified` : "No statement uploaded yet."}
              </div>
              <input ref={fileRef} type="file" accept=".csv,.pdf,text/csv,application/pdf" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFile(file); }} />
              <button onClick={() => fileRef.current?.click()} disabled={busy} className="w-full rounded-full px-4 py-3 font-semibold flex items-center justify-center gap-2 disabled:opacity-60" style={{ backgroundColor: C.emerald, color: C.onEmerald }}>
                <Upload size={18} /> {busy ? "Reading…" : "Re-upload statement (PDF or CSV)"}
              </button>
              {done && <div className="text-xs mt-2" style={{ color: C.emerald }}>{done}</div>}
              {err && <div className="text-xs mt-2" style={{ color: C.copper }}>{err}</div>}
              <div className="text-xs mt-2" style={{ color: C.muted }}>Re-uploading is quick — I'll fold the new transactions in.</div>
            </Card>
          </Reveal>
        </div>

        <div className="space-y-5">
          <Reveal delay={190}>
            <Card>
              <div className="flex items-center justify-between py-1 text-sm">
                <span>Transactions on file</span>
                <span style={{ color: C.muted }}>{total}</span>
              </div>
              <div className="h-px my-1" style={{ backgroundColor: C.line }} />
              <div className="flex items-center justify-between py-1 text-sm">
                <span>Savings goal</span>
                <span className="flex items-center gap-1" style={{ color: C.muted }}>{f.goal.name} ({inr(f.goal.target)}) <ChevronRight size={16} /></span>
              </div>
            </Card>
          </Reveal>

          <Reveal delay={250}>
            <Card>
              <div className="text-sm" style={{ color: C.muted }}>Your data is private. We never share or sell it.</div>
              <button className="flex items-center gap-2 text-sm font-semibold mt-3" style={{ color: C.copper }}>
                <Trash2 size={16} /> Delete my data
              </button>
            </Card>
          </Reveal>

          <Reveal delay={310}>
            <button onClick={handleLogout} className="flex items-center gap-2 text-sm font-semibold px-1" style={{ color: C.muted }}>
              <LogOut size={16} /> Log out
            </button>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
