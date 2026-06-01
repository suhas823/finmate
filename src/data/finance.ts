// FinMate finance engine — deterministic computation from real transactions.
// "Numbers from math, words from AI": every figure here is arithmetic.

export type Txn = {
  id: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  label: string | null;
  txn_date: string;
  note?: string | null;
  mood?: string | null;
  confidence: "high" | "medium" | "low";
  source: "statement" | "manual";
};

export type NewTxn = Omit<Txn, "id">;
export type Goal = { id?: string; name: string; target: number; saved: number };

export const DEFAULT_GOAL: Goal = { name: "Set a savings goal", target: 10000, saved: 0 };

const FIXED = new Set(["Rent"]);
const CATEGORY_COLORS: Record<string, string> = {
  Rent: "#1F6B43",
  Food: "#C75D33",
  Shopping: "#B0832F",
  Transport: "#2F8C57",
  Subscriptions: "#9C6B4A",
  "Snacks & Drinks": "#C75D33",
  Salary: "#1F6B43",
  Freelance: "#2F8C57",
  "Unclear UPI": "#8C8378",
  Other: "#8C8378",
};
const PALETTE = ["#1F6B43", "#C75D33", "#B0832F", "#2F8C57", "#9C6B4A", "#8C8378"];

export const colorFor = (cat: string, i: number) => CATEGORY_COLORS[cat] ?? PALETTE[i % PALETTE.length];

const monthDays = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
};

export function computeSummary(txns: Txn[], goal: Goal) {
  const income = txns.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expenses = txns.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const net = income - expenses;

  const byCat = new Map<string, number>();
  for (const t of txns) if (t.type === "expense") byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
  const categoryBreakdown = [...byCat.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount], i) => ({ name, amount, color: colorFor(name, i) }));

  const leaks = categoryBreakdown.filter((c) => !FIXED.has(c.name)).slice(0, 3).map((c) => ({ label: c.name, amount: c.amount }));

  const fixed = txns.filter((t) => t.type === "expense" && FIXED.has(t.category)).reduce((s, t) => s + t.amount, 0);
  const discretionary = Math.max(0, income - fixed - goal.target);
  const days = monthDays();
  const safePerDay = Math.round(discretionary / days);
  const monthLow = Math.round(discretionary * 0.92);
  const monthHigh = Math.round(discretionary * 1.08);

  const variableCats = categoryBreakdown.filter((c) => !FIXED.has(c.name));
  const totalVar = variableCats.reduce((s, c) => s + c.amount, 0) || 1;
  const categoryBudgets = variableCats.slice(0, 4).map((c) => {
    const allocation = discretionary * (c.amount / totalVar);
    const perDay = Math.max(0, Math.round(allocation / days));
    const usedPct = allocation > 0 ? Math.min(100, Math.round((c.amount / allocation) * 100)) : 0;
    return { name: c.name, perDay, usedPct, over: c.amount > allocation };
  });

  return {
    moneyIn: Math.round(income),
    moneyOut: Math.round(expenses),
    net: Math.round(net),
    safePerDay,
    monthLow,
    monthHigh,
    categoryBreakdown,
    leaks,
    categoryBudgets,
  };
}

// Sample data seeded into a fresh account so the app isn't empty.
export const SAMPLE_TXNS: NewTxn[] = [
  { amount: 32000, type: "income", category: "Salary", label: "Salary credit", txn_date: "2026-05-01", confidence: "high", source: "statement" },
  { amount: 12000, type: "expense", category: "Rent", label: "Rent — PG", txn_date: "2026-05-05", confidence: "high", source: "statement" },
  { amount: 2300, type: "expense", category: "Food", label: "Groceries", txn_date: "2026-05-06", confidence: "high", source: "statement" },
  { amount: 520, type: "expense", category: "Food", label: "Zomato", txn_date: "2026-05-09", confidence: "high", source: "statement" },
  { amount: 380, type: "expense", category: "Food", label: "Swiggy", txn_date: "2026-05-03", confidence: "high", source: "statement" },
  { amount: 1200, type: "expense", category: "Transport", label: "Metro pass", txn_date: "2026-05-02", confidence: "high", source: "statement" },
  { amount: 260, type: "expense", category: "Transport", label: "Uber", txn_date: "2026-05-07", confidence: "high", source: "statement" },
  { amount: 80, type: "expense", category: "Transport", label: "BHARATPE", txn_date: "2026-05-13", confidence: "low", source: "statement" },
  { amount: 860, type: "expense", category: "Shopping", label: "Amazon", txn_date: "2026-05-10", confidence: "high", source: "statement" },
  { amount: 540, type: "expense", category: "Shopping", label: "Myntra", txn_date: "2026-05-16", confidence: "high", source: "statement" },
  { amount: 380, type: "expense", category: "Snacks & Drinks", label: "Cafe Coffee Day", txn_date: "2026-05-11", confidence: "medium", source: "statement" },
  { amount: 60, type: "expense", category: "Snacks & Drinks", label: "PAYTMQR", txn_date: "2026-05-12", confidence: "low", source: "statement" },
  { amount: 199, type: "expense", category: "Subscriptions", label: "Netflix", txn_date: "2026-05-04", confidence: "high", source: "statement" },
  { amount: 119, type: "expense", category: "Subscriptions", label: "Spotify", txn_date: "2026-05-04", confidence: "high", source: "statement" },
  { amount: 500, type: "expense", category: "Unclear UPI", label: "RAMESH KUMAR", txn_date: "2026-05-18", confidence: "low", source: "statement" },
];

// Rule-based categorisation for parsed statement lines.
const RULES: { kw: string[]; category: string }[] = [
  { kw: ["rent", "landlord", "hostel", "pg "], category: "Rent" },
  { kw: ["swiggy", "zomato", "restaurant", "cafe", "coffee", "dominos", "mcdonald", "kfc", "dhaba", "bakery", "food"], category: "Food" },
  { kw: ["grocery", "groceries", "bigbasket", "blinkit", "zepto", "dmart", "supermarket", "kirana"], category: "Food" },
  { kw: ["uber", "ola", "rapido", "metro", "dmrc", "irctc", "redbus", "cab", "petrol", "fuel", "auto"], category: "Transport" },
  { kw: ["netflix", "spotify", "prime", "hotstar", "youtube", "subscription"], category: "Subscriptions" },
  { kw: ["amazon", "flipkart", "myntra", "ajio", "meesho", "nykaa", "shopping"], category: "Shopping" },
  { kw: ["snack", "chai", "juice", "icecream", "pani"], category: "Snacks & Drinks" },
];

export function categorize(label: string, type: "income" | "expense"): { category: string; confidence: "high" | "medium" | "low" } {
  const l = label.toLowerCase();
  if (type === "income") {
    if (/salary|payroll|credit/.test(l)) return { category: "Salary", confidence: "high" };
    return { category: "Freelance", confidence: "medium" };
  }
  for (const r of RULES) {
    if (r.kw.some((k) => l.includes(k.trim()))) return { category: r.category, confidence: "high" };
  }
  if (/paytmqr|bharatpe|upi|imps|neft|@/.test(l)) return { category: "Unclear UPI", confidence: "low" };
  return { category: "Other", confidence: "medium" };
}
