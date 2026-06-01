import { useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Upload, Trash2, LogOut, Sparkles, X } from "lucide-react";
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
  const [err, setErr] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const email = session?.user?.email ?? "you@email.com";
  const name = email.split("@")[0];

  const total = f.transactions.length;
  const identified = total ? Math.round((f.transactions.filter((t) => t.confidence === "high").length / total) * 100) : 0;
  const latest = f.transactions[0]
    ? new Date(f.transactions[0].txn_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    : null;

  // Load learned memory for display
  useEffect(() => {
    f.refreshMemory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await signOut();
    nav("/");
  };

  // Re-upload: import, then jump to Review so the question loop is visible.
  const handleFile = async (file: File) => {
    setErr(null);
    setBusy(true);
    try {
      const { count } = await f.importFromFile(file);
      setBusy(false);
      if (!count) {
        setErr("No new transactions found (duplicates are skipped).");
        return;
      }
      nav("/review");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't read that file.");
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    await f.deleteAllData();
    setDeleting(false);
    setConfirmDelete(false);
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
              {err && <div className="text-xs mt-2" style={{ color: C.copper }}>{err}</div>}
              <div className="text-xs mt-2" style={{ color: C.muted }}>Re-uploading is quick — I'll fold the new transactions in and ask if anything's unclear.</div>
            </Card>
          </Reveal>

          {/* What FinMate has learned */}
          <Reveal delay={190}>
            <Card>
              <div className="eyebrow mb-3 flex items-center gap-1.5"><Sparkles size={12} /> What FinMate has learned</div>
              {f.memory.length === 0 ? (
                <p className="text-sm" style={{ color: C.muted }}>
                  Nothing yet. As you answer FinMate's questions, your confirmations are remembered here and reused on future uploads.
                </p>
              ) : (
                <div className="space-y-2">
                  {f.memory.map((m) => (
                    <div key={m.id} className="flex items-start justify-between gap-3 text-sm">
                      <div>
                        <div style={{ color: C.ink }}>{m.value}</div>
                        <div className="text-xs" style={{ color: C.muted }}>{m.key}</div>
                      </div>
                      <button onClick={() => f.deleteMemory(m.id)} aria-label="Forget this" style={{ color: C.muted }} className="shrink-0 mt-0.5">
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </Reveal>
        </div>

        <div className="space-y-5">
          <Reveal delay={250}>
            <Card>
              <div className="flex items-center justify-between py-1 text-sm">
                <span>Transactions on file</span>
                <span style={{ color: C.muted }}>{total}</span>
              </div>
              <div className="h-px my-1" style={{ backgroundColor: C.line }} />
              <div className="flex items-center justify-between py-1 text-sm">
                <span>Savings goal</span>
                <span style={{ color: C.muted }}>{f.goal.name} ({inr(f.goal.target)})</span>
              </div>
            </Card>
          </Reveal>

          <Reveal delay={310}>
            <Card>
              <div className="text-sm" style={{ color: C.muted }}>Your data is private. We never share or sell it.</div>
              {!confirmDelete ? (
                <button onClick={() => setConfirmDelete(true)} className="flex items-center gap-2 text-sm font-semibold mt-3" style={{ color: C.copper }}>
                  <Trash2 size={16} /> Delete my data
                </button>
              ) : (
                <div className="mt-3">
                  <div className="text-sm mb-2" style={{ color: C.ink }}>Delete all your transactions, goal, and learnings? This can't be undone.</div>
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmDelete(false)} className="flex-1 rounded-full py-2 text-sm font-semibold" style={{ border: `1px solid ${C.line}`, color: C.ink }}>
                      Keep my data
                    </button>
                    <button onClick={handleDelete} disabled={deleting} className="flex-1 rounded-full py-2 text-sm font-semibold disabled:opacity-60" style={{ backgroundColor: C.copper, color: C.onEmerald }}>
                      {deleting ? "Deleting…" : "Yes, delete"}
                    </button>
                  </div>
                </div>
              )}
            </Card>
          </Reveal>

          <Reveal delay={370}>
            <button onClick={handleLogout} className="flex items-center gap-2 text-sm font-semibold px-1" style={{ color: C.muted }}>
              <LogOut size={16} /> Log out
            </button>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
