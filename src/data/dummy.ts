// Dummy data for the FinMate shell. Replaced by real parsed data in later build steps.

export type Txn = {
  id: number;
  label: string;
  category: string;
  amount: number;
  type: "income" | "expense";
  date: string;
  confidence: "high" | "medium" | "low";
};

export const user = {
  name: "Rohit",
  fullName: "Rohit Sharma",
  email: "rohit@email.com",
  bank: "HDFC",
  lastUpdated: "24 May",
  identifiedPct: 85,
};

export const summary = {
  safePerDay: 485,
  monthLow: 12450,
  monthHigh: 15800,
  moneyIn: 32000,
  moneyOut: 27500,
  net: 4500,
};

export const leaks = [
  { label: "Snacks & Drinks", amount: 1240 },
  { label: "Online shopping", amount: 860 },
  { label: "Rides", amount: 720 },
];

export const categoryBreakdown = [
  { name: "Rent", amount: 12000, color: "#1F6B43" },
  { name: "Food", amount: 6200, color: "#C75D33" },
  { name: "Shopping", amount: 3400, color: "#B0832F" },
  { name: "Transport", amount: 3100, color: "#2F8C57" },
  { name: "Subscriptions", amount: 2800, color: "#9C6B4A" },
];

export const categoryBudgets = [
  { name: "Food", perDay: 160, usedPct: 70, over: false },
  { name: "Transport", perDay: 90, usedPct: 60, over: false },
  { name: "Shopping", perDay: 70, usedPct: 100, over: true },
  { name: "Eating out", perDay: 110, usedPct: 75, over: false },
];

export const goal = { name: "Emergency Fund", target: 10000, saved: 4500 };

export const transactions: Txn[] = [
  { id: 1, label: "Salary — Acme Corp", category: "Salary", amount: 32000, type: "income", date: "01 May", confidence: "high" },
  { id: 2, label: "Rent — Landlord", category: "Rent", amount: 9000, type: "expense", date: "03 May", confidence: "high" },
  { id: 3, label: "Swiggy", category: "Food", amount: 320, type: "expense", date: "05 May", confidence: "high" },
  { id: 4, label: "PAYTMQR", category: "Unclear UPI", amount: 80, type: "expense", date: "06 May", confidence: "low" },
  { id: 5, label: "BHARATPE", category: "Unclear UPI", amount: 40, type: "expense", date: "06 May", confidence: "low" },
  { id: 6, label: "Cafe Coffee Day", category: "Snacks & Drinks", amount: 380, type: "expense", date: "07 May", confidence: "medium" },
  { id: 7, label: "Uber", category: "Rides", amount: 140, type: "expense", date: "08 May", confidence: "high" },
  { id: 8, label: "Netflix", category: "Subscriptions", amount: 199, type: "expense", date: "09 May", confidence: "high" },
  { id: 9, label: "RAMESH KUMAR", category: "Unclear UPI", amount: 200, type: "expense", date: "10 May", confidence: "low" },
  { id: 10, label: "Blinkit", category: "Food", amount: 540, type: "expense", date: "12 May", confidence: "high" },
  { id: 11, label: "Amazon", category: "Online shopping", amount: 860, type: "expense", date: "14 May", confidence: "high" },
  { id: 12, label: "Chai stall", category: "Snacks & Drinks", amount: 20, type: "expense", date: "15 May", confidence: "medium" },
];
