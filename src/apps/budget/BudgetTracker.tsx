import { useState, useEffect, useMemo } from "react";
import "./BudgetTracker.css";

interface Transaction {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string;
  date: string;
}

const CATEGORIES = [
  "Food",
  "Transport",
  "Entertainment",
  "Bills",
  "Shopping",
  "Health",
  "Income",
  "Other",
];

const CATEGORY_ICONS: Record<string, string> = {
  Food: "\u{1F354}",
  Transport: "\u{1F697}",
  Entertainment: "\u{1F3AC}",
  Bills: "\u{1F4C4}",
  Shopping: "\u{1F6CD}",
  Health: "\u{2764}",
  Income: "\u{1F4B0}",
  Other: "\u{1F4CC}",
};

const BAR_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#06b6d4",
  "#10b981",
  "#64748b",
];

const STORAGE_KEY = "budget-tracker-transactions";

function getMonthKey(date: string) {
  return date.slice(0, 7);
}

function formatCurrency(n: number) {
  return "$" + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function getMonthOptions(transactions: Transaction[]): string[] {
  const months = new Set<string>();
  const now = new Date();
  months.add(now.toISOString().slice(0, 7));
  transactions.forEach((t) => months.add(getMonthKey(t.date)));
  return Array.from(months).sort().reverse();
}

function formatMonthLabel(key: string) {
  const [y, m] = key.split("-");
  const date = new Date(Number(y), Number(m) - 1);
  return date.toLocaleString("default", { month: "long", year: "numeric" });
}

export default function BudgetTracker() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [selectedMonth, setSelectedMonth] = useState(
    () => new Date().toISOString().slice(0, 7)
  );
  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions]);

  const monthTx = useMemo(
    () => transactions.filter((t) => getMonthKey(t.date) === selectedMonth),
    [transactions, selectedMonth]
  );

  const totalIncome = useMemo(
    () =>
      monthTx
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0),
    [monthTx]
  );
  const totalExpense = useMemo(
    () =>
      monthTx
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + t.amount, 0),
    [monthTx]
  );

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {};
    monthTx
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [monthTx]);

  const maxCategoryAmount = categoryTotals.length
    ? categoryTotals[0][1]
    : 0;

  function addTransaction() {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0 || !description.trim()) return;
    const tx: Transaction = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      type,
      amount: amt,
      category: type === "income" ? "Income" : category,
      description: description.trim(),
      date,
    };
    setTransactions((prev) =>
      [...prev, tx].sort((a, b) => b.date.localeCompare(a.date))
    );
    setAmount("");
    setDescription("");
  }

  function deleteTransaction(id: string) {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }

  function exportCSV() {
    const header = "Date,Type,Category,Description,Amount\n";
    const rows = monthTx
      .map(
        (t) =>
          `${t.date},${t.type},${t.category},"${t.description}",${t.amount}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `budget-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const monthOptions = getMonthOptions(transactions);

  return (
    <div className="bt-root">
      <div className="bt-container">
        <div className="bt-header">
          <h1>Budget Tracker</h1>
          <p>Track your income and expenses</p>
        </div>

        {/* Summary Cards */}
        <div className="bt-summary">
          <div className="bt-card">
            <div className="bt-card-label">Income</div>
            <div className="bt-card-value income">
              {formatCurrency(totalIncome)}
            </div>
          </div>
          <div className="bt-card">
            <div className="bt-card-label">Expenses</div>
            <div className="bt-card-value expense">
              {formatCurrency(totalExpense)}
            </div>
          </div>
          <div className="bt-card">
            <div className="bt-card-label">Balance</div>
            <div className="bt-card-value balance">
              {formatCurrency(totalIncome - totalExpense)}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bt-controls">
          <select
            className="bt-month-select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>
          <button className="bt-btn bt-btn-outline" onClick={exportCSV}>
            Export CSV
          </button>
        </div>

        {/* Form + Chart */}
        <div className="bt-columns">
          <div className="bt-form-card">
            <h2>Add Transaction</h2>
            <div className="bt-type-toggle">
              <button
                className={`bt-type-btn ${type === "expense" ? "active-expense" : ""}`}
                onClick={() => setType("expense")}
              >
                Expense
              </button>
              <button
                className={`bt-type-btn ${type === "income" ? "active-income" : ""}`}
                onClick={() => setType("income")}
              >
                Income
              </button>
            </div>
            <div className="bt-form-group">
              <label>Amount</label>
              <input
                type="number"
                placeholder="0.00"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            {type === "expense" && (
              <div className="bt-form-group">
                <label>Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.filter((c) => c !== "Income").map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="bt-form-group">
              <label>Description</label>
              <input
                type="text"
                placeholder="What was it for?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTransaction()}
              />
            </div>
            <div className="bt-form-group">
              <label>Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <button
              className={`bt-btn ${type === "income" ? "bt-btn-green" : "bt-btn-primary"}`}
              style={{ width: "100%", marginTop: 4 }}
              onClick={addTransaction}
            >
              Add {type === "income" ? "Income" : "Expense"}
            </button>
          </div>

          <div className="bt-chart-card">
            <h2>Spending by Category</h2>
            {categoryTotals.length === 0 ? (
              <div className="bt-chart-empty">
                No expenses this month yet.
              </div>
            ) : (
              categoryTotals.map(([cat, total], i) => (
                <div className="bt-chart-bar-row" key={cat}>
                  <span className="bt-chart-label">
                    {CATEGORY_ICONS[cat] || ""} {cat}
                  </span>
                  <div className="bt-chart-bar-track">
                    <div
                      className="bt-chart-bar-fill"
                      style={{
                        width: `${(total / maxCategoryAmount) * 100}%`,
                        background: BAR_COLORS[i % BAR_COLORS.length],
                      }}
                    />
                  </div>
                  <span className="bt-chart-bar-amount">
                    {formatCurrency(total)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Transactions List */}
        <div className="bt-transactions">
          <h2>Transactions</h2>
          {monthTx.length === 0 ? (
            <div className="bt-empty">
              No transactions for {formatMonthLabel(selectedMonth)}.
            </div>
          ) : (
            monthTx.map((t) => (
              <div className="bt-tx-item" key={t.id}>
                <div className={`bt-tx-icon ${t.type}`}>
                  {CATEGORY_ICONS[t.category] || "\u{1F4CC}"}
                </div>
                <div className="bt-tx-info">
                  <div className="bt-tx-desc">{t.description}</div>
                  <div className="bt-tx-meta">
                    {t.category} &middot; {t.date}
                  </div>
                </div>
                <div className={`bt-tx-amount ${t.type}`}>
                  {t.type === "income" ? "+" : "-"}
                  {formatCurrency(t.amount)}
                </div>
                <button
                  className="bt-tx-delete"
                  onClick={() => deleteTransaction(t.id)}
                  title="Delete"
                >
                  &times;
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
