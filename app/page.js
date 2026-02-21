"use client";

import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "aurora-ledger-transactions";

const categories = [
  "Salary",
  "Freelance",
  "Food",
  "Housing",
  "Transport",
  "Entertainment",
  "Utilities",
  "Savings",
  "Other",
];

const categoryPalette = {
  Salary: "#2fa883",
  Freelance: "#45bfda",
  Food: "#f7974d",
  Housing: "#ef6d57",
  Transport: "#6b8bf4",
  Entertainment: "#9f6ce0",
  Utilities: "#ebb734",
  Savings: "#5bba6f",
  Other: "#8fa0aa",
};

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(isoString) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(isoString));
}

function AnimatedNumber({ value, type }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    let raf;
    const startValue = display;
    const duration = 450;
    const startTs = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - startTs) / duration);
      const eased = 1 - (1 - progress) * (1 - progress);
      const current = startValue + (value - startValue) * eased;
      setDisplay(current);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const color = type === "income" ? "text-income" : type === "expense" ? "text-expense" : "text-ink";

  return (
    <p className={`text-3xl font-bold tracking-tight sm:text-4xl ${color}`}>
      {display < 0 ? `-${formatCurrency(Math.abs(display))}` : formatCurrency(display)}
    </p>
  );
}

function RingChart({ transactions }) {
  const [activeCategory, setActiveCategory] = useState(null);
  const expenseEntries = useMemo(() => {
    const map = new Map();
    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
    }

    const entries = [...map.entries()].sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, amount]) => sum + amount, 0);
    return { entries, total };
  }, [transactions]);

  const circumference = 2 * Math.PI * 44;
  let offset = 0;

  const hasActive = Boolean(activeCategory);

  return (
    <div className="flex flex-wrap items-center gap-4" onMouseLeave={() => setActiveCategory(null)}>
      <svg
        viewBox="0 0 120 120"
        className="h-[220px] w-[220px] transition-transform duration-300 hover:scale-[1.02]"
        aria-label="Spending ring chart"
      >
        <circle cx="60" cy="60" r="44" fill="none" stroke="rgba(16,35,41,0.12)" strokeWidth="14" />
        {expenseEntries.entries.map(([category, amount], index) => {
          const ratio = expenseEntries.total ? amount / expenseEntries.total : 0;
          const segment = ratio * circumference;
          const currentOffset = offset;
          const isActive = activeCategory === category;
          offset += segment;

          return (
            <circle
              key={category}
              cx="60"
              cy="60"
              r="44"
              fill="none"
              stroke={categoryPalette[category] || categoryPalette.Other}
              strokeWidth="14"
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
              strokeDasharray={`${segment} ${circumference - segment}`}
              strokeDashoffset={-currentOffset}
              className="cursor-pointer opacity-0 transition-all duration-300 [animation:popIn_420ms_ease_forwards]"
              style={{
                animationDelay: `${80 + index * 90}ms`,
                opacity: hasActive ? (isActive ? 1 : 0.32) : 1,
                filter: isActive ? "drop-shadow(0 0 10px rgba(16,35,41,0.28))" : "none",
                strokeWidth: isActive ? 16 : 14,
              }}
              onMouseEnter={() => setActiveCategory(category)}
            />
          );
        })}
      </svg>

      <ul className="grid gap-2 text-sm text-ink/80">
        {expenseEntries.entries.length === 0 ? (
          <li>No expense data yet</li>
        ) : (
          expenseEntries.entries.map(([category, amount]) => {
            const ratio = expenseEntries.total ? Math.round((amount / expenseEntries.total) * 100) : 0;
            const isActive = activeCategory === category;
            return (
              <li
                key={category}
                className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 transition-all duration-200 ${
                  isActive ? "bg-white/70 text-ink shadow-sm" : "hover:bg-white/50"
                } ${hasActive && !isActive ? "opacity-45" : "opacity-100"}`}
                tabIndex={0}
                onMouseEnter={() => setActiveCategory(category)}
                onFocus={() => setActiveCategory(category)}
                onBlur={() => setActiveCategory(null)}
              >
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: categoryPalette[category] || categoryPalette.Other }}
                />
                <span>
                  {category}: {formatCurrency(amount)} ({ratio}%)
                </span>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}

export default function Page() {
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState({
    name: "",
    amount: "",
    type: "income",
    category: "Salary",
  });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        setLoaded(true);
        return;
      }

      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const safe = parsed.filter(
          (item) =>
            typeof item?.id === "string" &&
            typeof item?.name === "string" &&
            typeof item?.amount === "number" &&
            (item?.type === "income" || item?.type === "expense") &&
            typeof item?.category === "string" &&
            typeof item?.createdAt === "string"
        );
        setTransactions(safe);
      }
    } catch {
      setTransactions([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions, loaded]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.type === "income") income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, balance: income - expense };
  }, [transactions]);

  const onSubmit = (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const amount = Number(form.amount);
    if (!name || !Number.isFinite(amount) || amount <= 0) return;

    setTransactions((prev) => [
      {
        id: crypto.randomUUID(),
        name,
        amount,
        type: form.type,
        category: form.category,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);

    setForm({ name: "", amount: "", type: "income", category: "Salary" });
  };

  const deleteTx = (id) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  };

  return (
    <main className="relative mx-auto grid w-[min(1100px,92vw)] gap-5 pb-14 pt-8 sm:pt-10">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-[38vw] min-h-[280px] w-[38vw] min-w-[280px] rounded-full bg-[#b8e7c9]/40 blur-xl animate-drift" />
        <div className="absolute -bottom-24 -right-16 h-[34vw] min-h-[240px] w-[34vw] min-w-[240px] rounded-full bg-[#f8d7bb]/45 blur-xl animate-drift [animation-delay:1300ms]" />
        <div className="grid-mask absolute inset-0" />
      </div>

      <header className="animate-reveal [animation-delay:60ms]">
        <p className="text-xs uppercase tracking-[0.2em] text-ink/65">Smart Budgeting</p>
        <h1 className="mt-2 font-[var(--font-fraunces)] text-5xl leading-[0.95] sm:text-6xl">Aurora Ledger</h1>
        <p className="mt-3 max-w-2xl text-ink/70">
          Track income, expenses, and momentum with a fluid dashboard tuned for daily decisions.
        </p>
      </header>

      <section className="grid grid-cols-12 gap-4 animate-reveal [animation-delay:140ms]">
        <article className="glass-card col-span-12 p-5 sm:col-span-4">
          <p className="text-sm text-ink/65">Current Balance</p>
          <AnimatedNumber value={totals.balance} />
        </article>
        <article className="glass-card col-span-12 p-5 sm:col-span-4">
          <p className="text-sm text-ink/65">Total Income</p>
          <AnimatedNumber value={totals.income} type="income" />
        </article>
        <article className="glass-card col-span-12 p-5 sm:col-span-4">
          <p className="text-sm text-ink/65">Total Expenses</p>
          <AnimatedNumber value={totals.expense} type="expense" />
        </article>
      </section>

      <section className="grid grid-cols-12 gap-4">
        <article className="glass-card col-span-12 animate-reveal p-5 [animation-delay:220ms] lg:col-span-5">
          <h2 className="font-[var(--font-fraunces)] text-2xl">Add Transaction</h2>
          <form onSubmit={onSubmit} className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm text-ink/70">
              Name
              <input
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                required
                placeholder="Salary, Groceries, Rent"
                className="rounded-xl border border-ink/15 bg-white/80 px-3 py-2.5 outline-none transition focus:border-sun"
              />
            </label>

            <label className="grid gap-1 text-sm text-ink/70">
              Amount
              <input
                type="number"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
                required
                placeholder="0.00"
                className="rounded-xl border border-ink/15 bg-white/80 px-3 py-2.5 outline-none transition focus:border-sun"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm text-ink/70">
                Type
                <select
                  value={form.type}
                  onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
                  className="rounded-xl border border-ink/15 bg-white/80 px-3 py-2.5 outline-none transition focus:border-sun"
                >
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
              </label>

              <label className="grid gap-1 text-sm text-ink/70">
                Category
                <select
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  className="rounded-xl border border-ink/15 bg-white/80 px-3 py-2.5 outline-none transition focus:border-sun"
                >
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
            </div>

            <button
              type="submit"
              className="mt-2 rounded-xl bg-gradient-to-br from-sun to-[#ffd887] px-4 py-2.5 font-semibold text-ink transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              Add Transaction
            </button>
          </form>
        </article>

        <article className="glass-card col-span-12 animate-reveal p-5 [animation-delay:280ms] lg:col-span-7">
          <h2 className="font-[var(--font-fraunces)] text-2xl">Spending Pulse</h2>
          <p className="mt-1 text-sm text-ink/70">Expense share by category</p>
          <div className="mt-3">
            <RingChart transactions={transactions} />
          </div>
        </article>
      </section>

      <section className="glass-card animate-reveal p-5 [animation-delay:360ms]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-[var(--font-fraunces)] text-2xl">Transaction History</h2>
          <button
            type="button"
            onClick={() => setTransactions([])}
            className="rounded-lg border border-ink/20 px-3 py-1.5 text-sm transition hover:bg-white/70"
          >
            Clear All
          </button>
        </div>

        {transactions.length === 0 ? (
          <p className="mt-4 rounded-xl border border-ink/15 bg-white/60 px-4 py-3 text-ink/70">
            No transactions yet. Add one to start tracking your cashflow.
          </p>
        ) : (
          <ul className="mt-4 grid gap-2">
            {transactions.map((tx, index) => (
              <li
                key={tx.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-ink/15 bg-white/70 px-4 py-3 opacity-0 animate-popIn"
                style={{ animationDelay: `${Math.min(280, index * 45)}ms` }}
              >
                <div>
                  <p className="font-semibold">{tx.name}</p>
                  <p className="text-sm text-ink/65">
                    {tx.category} • {formatDate(tx.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <p className={`font-semibold ${tx.type === "income" ? "text-income" : "text-expense"}`}>
                    {tx.type === "income" ? "+" : "-"}
                    {formatCurrency(tx.amount)}
                  </p>
                  <button
                    type="button"
                    onClick={() => deleteTx(tx.id)}
                    className="h-7 w-7 rounded-full bg-expense/15 text-expense transition hover:scale-105"
                    aria-label="Delete transaction"
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
