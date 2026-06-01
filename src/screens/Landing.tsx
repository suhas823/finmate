import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Wallet,
  HeartHandshake,
} from "lucide-react";

// Light premium palette (Copilot-inspired marketing surface)
const L = {
  bg: "#FBFAF6",
  bg2: "#F3EFE7",
  ink: "#1A1714",
  muted: "#6B6258",
  line: "#E7E1D6",
  emerald: "#1F6B43",
  emerald2: "#2F8C57",
  gold: "#C9A86A",
  card: "#FFFFFF",
};

// Dark app palette (used for the "product screenshot" mockups)
const D = {
  surface: "#241F1B",
  bg: "#1A1714",
  ivory: "#F3EBDD",
  muted: "#A89E8E",
  line: "#3A332C",
  gold: "#C9A86A",
  emerald: "#5FBE8E",
  emeraldGrad: "linear-gradient(150deg, #1E5E3E 0%, #2F8C57 100%)",
  emeraldWash: "#22302A",
  copper: "#D98A57",
  copperWash: "#322620",
};

function inr(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

/* ---------- product-screenshot mockups (dark app cards) ---------- */

function PhoneMock() {
  return (
    <div
      className="mx-auto w-full max-w-[300px] rounded-[36px] p-3 shadow-2xl"
      style={{ backgroundColor: "#100E0C", border: `1px solid ${D.line}` }}
    >
      <div className="rounded-[26px] p-4 space-y-3" style={{ backgroundColor: D.bg }}>
        <div className="flex items-center justify-between">
          <span className="font-display" style={{ color: D.ivory, fontWeight: 600 }}>Hi Rohit</span>
          <span className="text-[10px] px-2 py-1 rounded-full" style={{ color: D.muted, border: `1px solid ${D.line}` }}>
            Updated 24 May
          </span>
        </div>
        <div className="rounded-2xl p-4" style={{ background: D.emeraldGrad, border: "1px solid rgba(201,168,106,0.35)" }}>
          <div className="text-[10px] uppercase tracking-widest" style={{ color: "rgba(243,235,221,0.8)" }}>
            You can safely spend
          </div>
          <div className="font-display" style={{ color: D.ivory, fontSize: 38, fontWeight: 600, lineHeight: 1 }}>
            ₹485<span style={{ fontSize: 16 }}>/day</span>
          </div>
          <div className="text-[11px] mt-1" style={{ color: "rgba(243,235,221,0.8)" }}>≈ ₹12,450–15,800 left this month</div>
        </div>
        <div className="rounded-xl px-3 py-2 text-[11px]" style={{ backgroundColor: D.emeraldWash, color: D.ivory, border: `1px solid ${D.line}` }}>
          Rent, bills & your ₹10,000 savings are set aside ✓
        </div>
        <div className="rounded-xl p-3" style={{ backgroundColor: D.surface, border: `1px solid ${D.line}` }}>
          <div className="text-[10px] uppercase tracking-widest mb-2" style={{ color: D.gold }}>Where your money's going</div>
          {[["Snacks & Drinks", 1240], ["Online shopping", 860], ["Rides", 720]].map(([k, v]) => (
            <div key={k as string} className="flex justify-between text-[12px] py-0.5" style={{ color: D.ivory }}>
              <span>{k}</span>
              <span style={{ color: D.copper }}>{inr(v as number)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FloatCard({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="rounded-3xl p-5 shadow-2xl"
      style={{ backgroundColor: D.surface, border: `1px solid ${D.line}`, color: D.ivory }}
    >
      {children}
    </div>
  );
}

/* ---------- small UI ---------- */

function Btn({ to, children, variant = "solid" }: { to: string; children: React.ReactNode; variant?: "solid" | "ghost" }) {
  const solid = {
    backgroundColor: L.emerald,
    color: "#FBFAF6",
    border: `1px solid ${L.emerald}`,
  };
  const ghost = { backgroundColor: "transparent", color: L.ink, border: `1px solid ${L.line}` };
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition hover:-translate-y-0.5"
      style={variant === "solid" ? solid : ghost}
    >
      {children}
    </Link>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm whitespace-nowrap"
      style={{ backgroundColor: L.card, border: `1px solid ${L.line}`, color: L.ink }}
    >
      {children}
    </span>
  );
}

/* ---------- page ---------- */

export default function Landing() {
  return (
    <div className="relative z-10 min-h-screen" style={{ backgroundColor: L.bg, color: L.ink }}>
      {/* NAV */}
      <header
        className="sticky top-0 z-30 backdrop-blur"
        style={{ backgroundColor: "rgba(251,250,246,0.8)", borderBottom: `1px solid ${L.line}` }}
      >
        <nav className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <span className="font-display text-xl" style={{ fontWeight: 600, letterSpacing: "0.02em" }}>FinMate</span>
          <div className="hidden md:flex items-center gap-8 text-sm" style={{ color: L.muted }}>
            <a href="#features">Features</a>
            <a href="#reviews">Reviews</a>
            <a href="#pricing">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/home" className="hidden sm:inline text-sm font-medium" style={{ color: L.ink }}>Log in</Link>
            <Btn to="/start">Get started</Btn>
          </div>
        </nav>
      </header>

      {/* HERO */}
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-12 md:pt-24 md:pb-16">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          <div>
            <span
              className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold mb-6"
              style={{ backgroundColor: "rgba(31,107,67,0.08)", color: L.emerald }}
            >
              <Sparkles size={14} /> Built for India · UPI-native
            </span>
            <h1 className="font-display" style={{ fontSize: "clamp(2.5rem, 6vw, 4rem)", fontWeight: 600, lineHeight: 1.05, letterSpacing: "-0.02em" }}>
              Know where your salary actually goes.
            </h1>
            <p className="mt-5 text-lg max-w-md" style={{ color: L.muted }}>
              FinMate reads your bank statement and tells you what's safe to spend today — after rent, bills, and savings. No spreadsheets. No judgement.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Btn to="/start">Get started — it's free <ArrowRight size={16} /></Btn>
              <a href="#features" className="inline-flex items-center gap-1 text-sm font-semibold" style={{ color: L.ink }}>
                See how it works →
              </a>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <Pill><span style={{ color: L.emerald }}>●</span> Safe today {inr(485)}</Pill>
              <Pill>Rent protected ✓</Pill>
              <Pill><span style={{ color: L.gold }}>●</span> Savings 45%</Pill>
            </div>
          </div>
          <div className="relative">
            <div
              className="absolute -inset-6 rounded-[40px] -z-10 hidden lg:block"
              style={{ background: "radial-gradient(60% 60% at 60% 30%, rgba(201,168,106,0.18), transparent 70%)" }}
            />
            <PhoneMock />
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="mx-auto max-w-6xl px-6 pb-12">
        <p className="text-center text-sm" style={{ color: L.muted }}>
          Works with statements from <span style={{ color: L.ink, fontWeight: 600 }}>HDFC · SBI · ICICI · GPay · PhonePe · Paytm</span> and more.
        </p>
      </section>

      {/* VALUE PROPS */}
      <section className="py-16 md:py-24" style={{ backgroundColor: L.bg2 }}>
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-display text-center" style={{ fontSize: "clamp(1.8rem,4vw,2.6rem)", fontWeight: 600 }}>
            Your money, beautifully clear.
          </h2>
          <p className="text-center mt-3 max-w-xl mx-auto" style={{ color: L.muted }}>
            Not another budgeting chore. One honest answer to the only question that matters: am I okay right now?
          </p>
          <div className="grid sm:grid-cols-3 gap-5 mt-12">
            {[
              { icon: Wallet, title: "Safe-to-spend, daily", body: "Know exactly what you can spend today, after the essentials are protected." },
              { icon: TrendingDown, title: "Catch the leaks", body: "See the tiny UPI spends that quietly drain your salary — your 'second rent'." },
              { icon: HeartHandshake, title: "Zero judgement", body: "Honest, friendly clarity in plain language. Never a lecture, never shame." },
            ].map((v) => (
              <div key={v.title} className="rounded-3xl p-6" style={{ backgroundColor: L.card, border: `1px solid ${L.line}` }}>
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: "rgba(31,107,67,0.10)", color: L.emerald }}>
                  <v.icon size={22} />
                </div>
                <h3 className="font-semibold text-lg">{v.title}</h3>
                <p className="mt-2 text-sm" style={{ color: L.muted }}>{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-20 md:py-28 space-y-24 md:space-y-32">
        {/* Feature 1 */}
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div>
            <span className="eyebrow" style={{ color: L.emerald }}>Safe to spend</span>
            <h2 className="font-display mt-3" style={{ fontSize: "clamp(1.8rem,4vw,2.6rem)", fontWeight: 600, lineHeight: 1.1 }}>
              What can I spend today?
            </h2>
            <p className="mt-4 text-base" style={{ color: L.muted }}>
              FinMate protects your rent, bills and savings first — then shows a calm daily number you can actually trust. Always a safe range, never a fragile guess.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {["Rent & fixed costs protected automatically", "A daily safe-to-spend range, not a scary balance", "Updates the moment you re-upload your statement"].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <Check size={18} style={{ color: L.emerald, flexShrink: 0, marginTop: 1 }} /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex justify-center">
            <div className="w-full max-w-sm">
              <FloatCard>
                <div className="text-xs uppercase tracking-widest" style={{ color: D.gold }}>You can safely spend</div>
                <div className="font-display mt-2" style={{ fontSize: 52, fontWeight: 600, lineHeight: 1, color: D.ivory }}>
                  ₹485<span style={{ fontSize: 20 }}>/day</span>
                </div>
                <div className="text-sm mt-2" style={{ color: D.muted }}>≈ ₹12,450–15,800 left this month</div>
                <div className="mt-4 rounded-xl px-3 py-2 text-xs" style={{ backgroundColor: D.emeraldWash, border: `1px solid ${D.line}`, color: D.ivory }}>
                  Rent, bills & your ₹10,000 savings are set aside ✓
                </div>
              </FloatCard>
            </div>
          </div>
        </div>

        {/* Feature 2 (reversed) */}
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div className="lg:order-2">
            <span className="eyebrow" style={{ color: L.gold }}>Your second rent</span>
            <h2 className="font-display mt-3" style={{ fontSize: "clamp(1.8rem,4vw,2.6rem)", fontWeight: 600, lineHeight: 1.1 }}>
              The leaks you never notice.
            </h2>
            <p className="mt-4 text-base" style={{ color: L.muted }}>
              ₹20 chai, ₹80 snacks, ₹140 rides — individually invisible, together a second rent. FinMate groups your messy UPI spends and shows you the pattern.
            </p>
          </div>
          <div className="lg:order-1 flex justify-center">
            <div className="w-full max-w-sm">
              <FloatCard>
                <div className="rounded-xl p-4 mb-3" style={{ backgroundColor: D.copperWash, border: `1px solid ${D.line}` }}>
                  <div className="font-display" style={{ color: D.copper, fontSize: 17, fontWeight: 600 }}>Your second rent</div>
                  <p className="text-sm mt-1" style={{ color: D.ivory }}>47 tiny UPI payments added up to ₹1,180 — easy to miss, easy to trim.</p>
                </div>
                {[["Snacks & Drinks", 1240], ["Online shopping", 860], ["Rides", 720]].map(([k, v]) => (
                  <div key={k as string} className="flex justify-between text-sm py-1.5" style={{ color: D.ivory }}>
                    <span>{k}</span><span style={{ color: D.copper }}>{inr(v as number)}</span>
                  </div>
                ))}
              </FloatCard>
            </div>
          </div>
        </div>

        {/* Feature 3 */}
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div>
            <span className="eyebrow" style={{ color: L.emerald }}>Honest by design</span>
            <h2 className="font-display mt-3" style={{ fontSize: "clamp(1.8rem,4vw,2.6rem)", fontWeight: 600, lineHeight: 1.1 }}>
              Messy UPI? It just asks.
            </h2>
            <p className="mt-4 text-base" style={{ color: L.muted }}>
              When FinMate isn't sure what a payment was, it asks a quick question instead of guessing. No silent mistakes, no fake precision — clarity you can trust.
            </p>
          </div>
          <div className="flex justify-center">
            <div className="w-full max-w-sm">
              <FloatCard>
                <div className="text-xs uppercase tracking-widest mb-3" style={{ color: D.gold }}>A few I wasn't sure about</div>
                <div className="text-sm font-medium" style={{ color: D.ivory }}>Is this payment correct?</div>
                <div className="text-sm mb-3" style={{ color: D.muted }}>Cafe Coffee Day · ₹380</div>
                <div className="flex gap-2">
                  <span className="flex-1 text-center rounded-full py-2 text-sm font-semibold" style={{ backgroundColor: D.emeraldWash, color: D.emerald }}>Yes</span>
                  <span className="flex-1 text-center rounded-full py-2 text-sm font-semibold" style={{ backgroundColor: "rgba(201,168,106,0.16)", color: D.gold }}>Not sure</span>
                  <span className="flex-1 text-center rounded-full py-2 text-sm font-semibold" style={{ backgroundColor: D.copperWash, color: D.copper }}>No</span>
                </div>
              </FloatCard>
            </div>
          </div>
        </div>
      </section>

      {/* SOCIAL PROOF */}
      <section id="reviews" className="py-20 md:py-28" style={{ backgroundColor: L.bg2 }}>
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="font-display text-center" style={{ fontSize: "clamp(1.8rem,4vw,2.6rem)", fontWeight: 600 }}>
            First-jobbers, finally in control.
          </h2>
          <div className="grid md:grid-cols-3 gap-5 mt-12">
            {[
              { q: "I used to be scared to open my bank app by the 20th. Now I just check my safe-to-spend.", n: "Rohit, 23", r: "Pune" },
              { q: "It works even when I forget to log things. The re-upload catches everything.", n: "Sneha, 26", r: "Hyderabad" },
              { q: "Moving out broke my brain financially. FinMate gave me a model I can actually follow.", n: "Arjun, 22", r: "Gurugram" },
            ].map((t) => (
              <figure key={t.n} className="rounded-3xl p-6" style={{ backgroundColor: L.card, border: `1px solid ${L.line}` }}>
                <blockquote className="text-base" style={{ color: L.ink }}>“{t.q}”</blockquote>
                <figcaption className="mt-4 text-sm font-semibold">
                  {t.n} <span style={{ color: L.muted, fontWeight: 400 }}>· {t.r}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-12">
            {[
              { icon: ShieldCheck, t: "Bank-grade privacy" },
              { icon: Check, t: "We never sell your data" },
              { icon: Sparkles, t: "Made for first-jobbers" },
            ].map((b) => (
              <span key={b.t} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm" style={{ backgroundColor: L.card, border: `1px solid ${L.line}` }}>
                <b.icon size={16} style={{ color: L.emerald }} /> {b.t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <h2 className="font-display text-center" style={{ fontSize: "clamp(1.8rem,4vw,2.6rem)", fontWeight: 600 }}>
          Simple, honest pricing.
        </h2>
        <p className="text-center mt-3" style={{ color: L.muted }}>Free while we're in beta. And we'll never charge by selling your data.</p>
        <div className="mt-12 max-w-md mx-auto rounded-3xl p-8" style={{ backgroundColor: L.card, border: `1px solid ${L.line}`, boxShadow: "0 30px 60px -40px rgba(26,23,20,0.4)" }}>
          <div className="eyebrow" style={{ color: L.emerald }}>Beta</div>
          <div className="font-display mt-2" style={{ fontSize: 48, fontWeight: 600 }}>Free</div>
          <p className="text-sm mt-1" style={{ color: L.muted }}>Everything, while we build with you.</p>
          <ul className="mt-6 space-y-3 text-sm">
            {["Unlimited statement uploads", "Daily safe-to-spend", "Salary Leak Report", "One savings goal"].map((t) => (
              <li key={t} className="flex items-center gap-2"><Check size={18} style={{ color: L.emerald }} /> {t}</li>
            ))}
          </ul>
          <div className="mt-8"><Btn to="/start">Get started — it's free <ArrowRight size={16} /></Btn></div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="rounded-[32px] px-8 py-16 text-center" style={{ background: "linear-gradient(150deg, #1E5E3E 0%, #2F8C57 100%)", color: "#FBFAF6" }}>
          <h2 className="font-display" style={{ fontSize: "clamp(2rem,5vw,3rem)", fontWeight: 600, lineHeight: 1.1 }}>
            Ready to see where your salary goes?
          </h2>
          <p className="mt-4 max-w-md mx-auto" style={{ color: "rgba(251,250,246,0.85)" }}>
            Upload a statement, answer a few quick questions, and get clarity in under a minute.
          </p>
          <div className="mt-8 flex justify-center">
            <Link to="/start" className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition hover:-translate-y-0.5" style={{ backgroundColor: "#FBFAF6", color: L.emerald }}>
              Get started <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ borderTop: `1px solid ${L.line}` }}>
        <div className="mx-auto max-w-6xl px-6 py-14">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            <div className="col-span-2 md:col-span-2">
              <span className="font-display text-xl" style={{ fontWeight: 600 }}>FinMate</span>
              <p className="mt-3 text-sm max-w-xs" style={{ color: L.muted }}>
                The honest money clarity app for India's first-jobbers.
              </p>
            </div>
            {[
              { h: "Product", items: ["Features", "Pricing", "Security"] },
              { h: "Company", items: ["About", "Careers", "Blog"] },
              { h: "Legal", items: ["Privacy", "Terms"] },
            ].map((col) => (
              <div key={col.h}>
                <div className="text-sm font-semibold mb-3">{col.h}</div>
                <ul className="space-y-2 text-sm" style={{ color: L.muted }}>
                  {col.items.map((i) => <li key={i}>{i}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-12 pt-6 text-sm flex flex-col sm:flex-row justify-between gap-3" style={{ borderTop: `1px solid ${L.line}`, color: L.muted }}>
            <span>© 2026 FinMate. Made in India.</span>
            <span>Your data is private. We never share or sell it.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
