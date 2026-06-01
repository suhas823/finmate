import { useState } from "react";
import { Plus, X } from "lucide-react";
import { C } from "../theme";
import { useFinance } from "../lib/FinanceContext";

const categories = ["Food", "Rent", "Transport", "Subscriptions", "Snacks & Drinks", "Shopping", "Salary", "Freelance", "Other"];
const moods = ["😅", "💸", "🤑", "😭", "🎯"];
const today = () => new Date().toISOString().slice(0, 10);

export default function ManualEntry() {
  const { addTransaction } = useFinance();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(false);
  const [busy, setBusy] = useState(false);

  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"expense" | "income">("expense");
  const [category, setCategory] = useState("Food");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [mood, setMood] = useState<string | null>(null);

  const reset = () => {
    setAmount("");
    setType("expense");
    setCategory("Food");
    setDate(today());
    setNote("");
    setMood(null);
  };

  const add = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return;
    setBusy(true);
    await addTransaction({
      amount: amt,
      type,
      category,
      label: note || category,
      txn_date: date,
      note: note || null,
      mood,
      confidence: "high",
      source: "manual",
    });
    setBusy(false);
    setOpen(false);
    reset();
    setToast(true);
    setTimeout(() => setToast(false), 2200);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Add transaction"
        className="fixed right-5 bottom-24 lg:right-8 lg:bottom-8 w-14 h-14 rounded-full flex items-center justify-center transition hover:-translate-y-0.5"
        style={{ backgroundColor: C.emerald, color: C.onEmerald, zIndex: 30, boxShadow: "0 12px 28px -10px rgba(31,107,67,0.6)" }}
      >
        <Plus size={26} />
      </button>

      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 bottom-40 lg:bottom-24 px-4 py-2 rounded-full text-sm font-medium"
          style={{ backgroundColor: C.ink, color: C.bg, zIndex: 40 }}
        >
          Added ✓ — folded into your picture
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 flex items-end sm:items-center justify-center p-4"
          style={{ backgroundColor: "rgba(26,23,20,0.4)", zIndex: 50 }}
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-6 rise"
            style={{ backgroundColor: C.surface, border: `1px solid ${C.line}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-display" style={{ fontSize: 20, fontWeight: 600 }}>Add a transaction</span>
              <button onClick={() => setOpen(false)} style={{ color: C.muted }}><X size={20} /></button>
            </div>
            <p className="text-sm mb-4" style={{ color: C.muted }}>Log a spend or income — I'll fold it into your picture.</p>

            <label className="text-xs font-semibold" style={{ color: C.muted }}>AMOUNT</label>
            <div className="flex items-center rounded-xl px-3 mt-1 mb-4" style={{ border: `1px solid ${C.line}` }}>
              <span style={{ color: C.muted }}>₹</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full bg-transparent outline-none py-3 px-2 text-lg"
              />
            </div>

            <div className="flex rounded-full p-1 mb-4" style={{ backgroundColor: C.bg, border: `1px solid ${C.line}` }}>
              {(["expense", "income"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className="flex-1 rounded-full py-2 text-sm font-semibold capitalize transition"
                  style={type === t ? { backgroundColor: t === "income" ? C.emerald : C.copper, color: C.onEmerald } : { color: C.muted }}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-xs font-semibold" style={{ color: C.muted }}>CATEGORY</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl px-3 py-3 mt-1 bg-transparent outline-none"
                  style={{ border: `1px solid ${C.line}` }}
                >
                  {categories.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold" style={{ color: C.muted }}>DATE</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl px-3 py-3 mt-1 bg-transparent outline-none"
                  style={{ border: `1px solid ${C.line}` }}
                />
              </div>
            </div>

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note (optional)"
              maxLength={100}
              className="w-full rounded-xl px-3 py-3 mb-4 bg-transparent outline-none text-sm"
              style={{ border: `1px solid ${C.line}` }}
            />

            <div className="flex gap-2 mb-5">
              {moods.map((m) => (
                <button
                  key={m}
                  onClick={() => setMood(m)}
                  className="w-10 h-10 rounded-full text-lg transition"
                  style={mood === m ? { backgroundColor: C.emeraldWash, border: `1px solid ${C.emerald}` } : { border: `1px solid ${C.line}` }}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setOpen(false)} className="flex-1 rounded-full py-3 font-semibold" style={{ border: `1px solid ${C.line}`, color: C.ink }}>
                Cancel
              </button>
              <button onClick={add} disabled={busy} className="flex-1 rounded-full py-3 font-semibold disabled:opacity-60" style={{ backgroundColor: C.emerald, color: C.onEmerald }}>
                {busy ? "Adding…" : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
