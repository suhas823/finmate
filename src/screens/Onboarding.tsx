import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Upload, Lock, Sparkles, ArrowRight, FileDown } from "lucide-react";
import { C } from "../theme";
import { useAuth } from "../lib/AuthContext";
import { useFinance } from "../lib/FinanceContext";

const TOTAL = 5;
const banks = ["Select bank or app", "HDFC", "SBI", "ICICI", "Axis", "Kotak", "GPay", "PhonePe", "Paytm", "Other"];

export default function Onboarding() {
  const nav = useNavigate();
  const { signUp, signIn } = useAuth();
  const { importFromFile, upsertGoal, firstQuestion, askedCount, maxQuestions, flowDone, flowLoading, answerQuestion } = useFinance();
  const [step, setStep] = useState(1);
  const next = () => setStep((s) => Math.min(s + 1, TOTAL));
  const fileRef = useRef<HTMLInputElement>(null);
  const [goalTarget, setGoalTarget] = useState("10000");

  // Persist the savings goal captured in step 4 before landing on the dashboard.
  const finishQuestions = async () => {
    const target = Number(goalTarget);
    if (target > 0) await upsertGoal("Savings goal", target);
    next();
  };

  // auth form state
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [imported, setImported] = useState(0);
  const [pdfPassword, setPdfPassword] = useState("");

  const handleAuth = async () => {
    setErr(null);
    setNotice(null);
    if (!email || !password) {
      setErr("Enter your email and password.");
      return;
    }
    setBusy(true);
    const res = mode === "signup" ? await signUp(email, password) : await signIn(email, password);
    setBusy(false);
    if (res.error) {
      setErr(res.error.message);
      return;
    }
    if (mode === "signup" && res.needsConfirmation) {
      setNotice("Account created, but 'Confirm email' is ON in Supabase, so you're not logged in yet. Turn it off in Supabase (Authentication → Sign In / Providers → Email) and sign up again — or confirm via the email link, then log in.");
      setMode("login");
      return;
    }
    if (mode === "signup") next();
    else nav("/home");
  };

  const handleFile = async (file: File) => {
    setErr(null);
    setStep(3); // "reading" loader
    try {
      const { count } = await importFromFile(file, pdfPassword || undefined);
      if (!count) throw new Error("Couldn't extract any transactions from that file.");
      setImported(count);
      setStep(4);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong reading that file.";
      setErr(/password/i.test(msg) ? "This PDF looks password-protected. Add the password and try again." : msg);
      setStep(2);
    }
  };

  // auto-advance the final "crunching" step
  useEffect(() => {
    if (step === 5) {
      const t = setTimeout(() => nav("/home"), 1700);
      return () => clearTimeout(t);
    }
  }, [step, nav]);

  const inputStyle = { border: `1px solid ${C.line}` };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10" style={{ backgroundColor: C.bg, position: "relative", zIndex: 10 }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <span className="font-display" style={{ fontSize: 22, fontWeight: 600, letterSpacing: "0.04em" }}>FinMate</span>
        </div>
        <div className="flex items-center gap-1.5 mb-8 justify-center">
          {Array.from({ length: TOTAL }).map((_, i) => (
            <span key={i} className="h-1.5 rounded-full transition-all" style={{ width: i + 1 === step ? 28 : 8, backgroundColor: i + 1 <= step ? C.emerald : C.line }} />
          ))}
        </div>

        <div className="card p-6 lg:p-8 rise" key={step}>
          {/* Step 1 — Auth */}
          {step === 1 && (
            <div>
              <h1 className="font-display text-center" style={{ fontSize: 24, fontWeight: 600 }}>
                {mode === "signup" ? "Create your account" : "Welcome back"}
              </h1>
              <p className="text-sm text-center mt-2" style={{ color: C.muted }}>
                {mode === "signup" ? "It takes seconds. Your data stays private." : "Log in to see your money picture."}
              </p>
              <div className="space-y-3 mt-6">
                <div className="flex items-center rounded-xl px-3" style={inputStyle}>
                  <Mail size={16} style={{ color: C.muted }} />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" className="w-full bg-transparent outline-none py-3 px-2 text-sm" />
                </div>
                <div className="flex items-center rounded-xl px-3" style={inputStyle}>
                  <Lock size={16} style={{ color: C.muted }} />
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full bg-transparent outline-none py-3 px-2 text-sm" />
                </div>
                {err && <p className="text-sm" style={{ color: C.copper }}>{err}</p>}
                {notice && <p className="text-sm" style={{ color: C.emerald }}>{notice}</p>}
                <button onClick={handleAuth} disabled={busy} className="w-full rounded-full py-3 font-semibold flex items-center justify-center gap-2 disabled:opacity-60" style={{ backgroundColor: C.emerald, color: C.onEmerald }}>
                  {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
                  {!busy && <ArrowRight size={16} />}
                </button>
              </div>
              <button onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setErr(null); setNotice(null); }} className="text-sm mt-5 mx-auto block" style={{ color: C.muted }}>
                {mode === "signup" ? (<>Already have an account? <span style={{ color: C.emerald, fontWeight: 600 }}>Log in</span></>) : (<>New here? <span style={{ color: C.emerald, fontWeight: 600 }}>Create an account</span></>)}
              </button>
            </div>
          )}

          {/* Step 2 — Upload statement (CSV or PDF) */}
          {step === 2 && (
            <div>
              <h1 className="font-display" style={{ fontSize: 22, fontWeight: 600 }}>Upload your statement</h1>
              <p className="text-sm mt-1" style={{ color: C.muted }}>A PDF or CSV from your bank or UPI app.</p>

              <input ref={fileRef} type="file" accept=".csv,.pdf,text/csv,application/pdf" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFile(file); }} />

              <div className="rounded-2xl mt-5 py-8 flex flex-col items-center gap-2 text-center cursor-pointer" style={{ border: `1.5px dashed ${C.line}`, backgroundColor: C.emeraldWash }} onClick={() => fileRef.current?.click()}>
                <Upload size={26} style={{ color: C.emerald }} />
                <span className="font-semibold text-sm" style={{ color: C.emerald }}>Choose a PDF or CSV file</span>
                <span className="text-xs" style={{ color: C.muted }}>up to 25MB</span>
              </div>

              {err && <p className="text-sm mt-3" style={{ color: C.copper }}>{err}</p>}

              <a href="/sample-statement.csv" download className="flex items-center gap-1.5 text-sm mt-3" style={{ color: C.emerald, fontWeight: 600 }}>
                <FileDown size={15} /> No statement handy? Download a sample CSV
              </a>

              <label className="text-xs font-semibold mt-5 block" style={{ color: C.muted }}>WHICH BANK OR APP?</label>
              <select className="w-full rounded-xl px-3 py-3 mt-1 bg-transparent outline-none" style={inputStyle}>
                {banks.map((b) => <option key={b}>{b}</option>)}
              </select>
              <p className="text-xs mt-1.5" style={{ color: C.muted }}>So we can read it correctly — not to connect an account.</p>

              <div className="flex items-center gap-2 rounded-xl px-3 mt-4" style={inputStyle}>
                <Lock size={15} style={{ color: C.muted }} />
                <input
                  type="password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  placeholder="PDF password (only if protected)"
                  className="w-full bg-transparent outline-none py-3 text-sm"
                />
              </div>

              <button onClick={() => setStep(4)} className="text-sm mt-5 mx-auto block" style={{ color: C.muted }}>Skip for now — I'll add manually</button>
              <p className="text-xs text-center mt-3" style={{ color: C.muted }}>Your data is private. We never share or sell it.</p>
            </div>
          )}

          {/* Step 3 — Reading (loader) */}
          {step === 3 && (
            <div className="py-8 flex flex-col items-center text-center">
              <div className="animate-spin rounded-full mb-5" style={{ width: 48, height: 48, border: `3px solid ${C.line}`, borderTopColor: C.emerald }} />
              <h1 className="font-display" style={{ fontSize: 20, fontWeight: 600 }}>Making sense of your spending…</h1>
              <p className="text-sm mt-1" style={{ color: C.muted }}>Reading your statement, categorising the rows, and spotting patterns.</p>
              <p className="text-xs mt-3" style={{ color: C.muted }}>PDFs take ~20–60 seconds. We'll bail out if it stalls past 90s — just try again.</p>
            </div>
          )}

          {/* Step 4 — Quick question (now AI-generated when available) */}
          {step === 4 && (
            <div>
              <h1 className="font-display" style={{ fontSize: 22, fontWeight: 600 }}>A quick question</h1>
              <p className="text-sm mt-1" style={{ color: C.muted }}>
                {imported > 0 ? `Read ${imported} transactions. One quick check makes them more accurate.` : "Let's make your numbers accurate."}
              </p>

              <label className="text-xs font-semibold mt-5 block" style={{ color: C.muted }}>YOUR SAVINGS GOAL THIS MONTH</label>
              <div className="flex items-center rounded-xl px-3 mt-1" style={inputStyle}>
                <span style={{ color: C.muted }}>₹</span>
                <input
                  type="number"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  className="w-full bg-transparent outline-none py-3 px-2 text-lg"
                />
              </div>

              {(firstQuestion || flowLoading || (flowDone && askedCount > 0)) && (
                <div className="rounded-2xl p-4 mt-4" style={inputStyle}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="eyebrow flex items-center gap-1.5" style={{ color: C.emerald }}>
                      <Sparkles size={12} /> {flowDone ? "Quick checks done" : "Spotted a pattern"}
                    </div>
                    <span className="text-xs" style={{ color: C.muted }}>
                      {flowDone ? `${askedCount} answered` : `Q ${askedCount + 1} of up to ${maxQuestions}`}
                    </span>
                  </div>

                  {flowLoading && (
                    <div className="flex items-center gap-2 text-sm" style={{ color: C.muted }}>
                      <div className="animate-spin rounded-full" style={{ width: 16, height: 16, border: `2px solid ${C.line}`, borderTopColor: C.emerald }} />
                      Looking at your data…
                    </div>
                  )}

                  {!flowLoading && firstQuestion && (
                    <>
                      <div className="text-sm" style={{ color: C.ink, lineHeight: 1.5 }}>{firstQuestion.text}</div>
                      <div className="flex flex-wrap gap-2 mt-3">
                        {firstQuestion.suggestions.map((s) => (
                          <button key={s} onClick={() => answerQuestion(s)} className="rounded-full px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: C.emeraldWash, color: C.emerald }}>
                            {s}
                          </button>
                        ))}
                        <button onClick={() => answerQuestion("skip")} className="rounded-full px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: C.surface, color: C.muted, border: `1px solid ${C.line}` }}>
                          Skip
                        </button>
                      </div>
                    </>
                  )}

                  {!flowLoading && !firstQuestion && flowDone && (
                    <div className="text-sm" style={{ color: C.ink }}>✓ FinMate's happy with your categorisation.</div>
                  )}
                </div>
              )}

              <button onClick={finishQuestions} className="w-full rounded-full py-3 font-semibold mt-5 flex items-center justify-center gap-2" style={{ backgroundColor: C.emerald, color: C.onEmerald }}>
                Continue <ArrowRight size={16} />
              </button>
              <button onClick={finishQuestions} className="text-sm mt-3 mx-auto block" style={{ color: C.muted }}>Skip for now</button>
            </div>
          )}

          {/* Step 5 — Crunching (loader) */}
          {step === 5 && (
            <div className="py-8 flex flex-col items-center text-center">
              <Sparkles size={40} style={{ color: C.gold }} className="mb-4" />
              <h1 className="font-display" style={{ fontSize: 20, fontWeight: 600 }}>Building your money picture…</h1>
              <p className="text-sm mt-1" style={{ color: C.muted }}>Almost there!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
