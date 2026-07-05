"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api-client";
import StatCard from "@/components/stat-card";
import Modal from "@/components/modal";
import EmptyState from "@/components/empty-state";
import {
  Wallet,
  Plus,
  Trash2,
  Clock,
  TrendingUp,
  TrendingDown,
  PieChart,
  CreditCard,
  ArrowUpRight,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart as RPieChart,
  Pie,
  Cell,
} from "recharts";

interface ExpenseEntry {
  id: string;
  amount: string;
  currency: string;
  categoryName: string | null;
  categoryIcon: string | null;
  description: string | null;
  paymentMethod: string | null;
  merchant: string | null;
  spentAt: string;
}

interface ExpenseSummary {
  totalAmount: number;
  totalEntries: number;
  averagePerEntry: number;
  byCategory: Array<{
    categoryName: string | null;
    categoryIcon: string | null;
    totalAmount: string;
    entryCount: number;
  }>;
  byPaymentMethod: Array<{
    paymentMethod: string | null;
    totalAmount: string;
    entryCount: number;
  }>;
  dailyBreakdown: Array<{ date: string; totalAmount: string; entryCount: number }>;
}

interface Category {
  id: string;
  name: string;
  icon: string | null;
}

const PAYMENT_LABELS: Record<string, string> = {
  cash: "💵 Cash",
  credit_card: "💳 Credit",
  debit_card: "💳 Debit",
  upi: "📱 UPI",
  bank_transfer: "🏦 Transfer",
  wallet: "👛 Wallet",
  other: "📦 Other",
};

const PIE_COLORS = [
  "#f472b6", "#38bdf8", "#34d399", "#fbbf24",
  "#818cf8", "#f87171", "#a78bfa", "#fb923c",
  "#2dd4bf", "#e879f9", "#22d3ee", "#facc15",
];

export default function ExpensesPage() {
  const [entries, setEntries] = useState<ExpenseEntry[]>([]);
  const [todaySummary, setTodaySummary] = useState<ExpenseSummary | null>(null);
  const [weeklySummary, setWeeklySummary] = useState<ExpenseSummary | null>(null);
  const [monthlySummary, setMonthlySummary] = useState<ExpenseSummary | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"today" | "week" | "month">("month");

  // Form
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [desc, setDesc] = useState("");
  const [payment, setPayment] = useState("upi");
  const [merchant, setMerchant] = useState("");

  const load = useCallback(async () => {
    try {
      const [ent, ts, ws, ms, cats] = await Promise.all([
        api.getExpenses("limit=30"),
        api.getExpenseSummary("today"),
        api.getExpenseSummary("week"),
        api.getExpenseSummary("month"),
        api.getCategories(),
      ]);
      if (ent.success) setEntries((ent.data as ExpenseEntry[]) || []);
      if (ts.success) setTodaySummary(ts.data as ExpenseSummary);
      if (ws.success) setWeeklySummary(ws.data as ExpenseSummary);
      if (ms.success) setMonthlySummary(ms.data as ExpenseSummary);
      if (cats.success) setCategories((cats.data as Category[]) || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleLog = async () => {
    if (!amount) return;
    await api.logExpense({
      amount: parseFloat(amount),
      category_name: category || undefined,
      description: desc || undefined,
      payment_method: payment,
      merchant: merchant || undefined,
    });
    setShowModal(false);
    setAmount("");
    setCategory("");
    setDesc("");
    setMerchant("");
    load();
  };

  const handleDelete = async (id: string) => {
    await api.deleteExpense(id);
    load();
  };

  const activeSummary =
    period === "today" ? todaySummary : period === "week" ? weeklySummary : monthlySummary;

  const chartData =
    (period === "week" ? weeklySummary : monthlySummary)?.dailyBreakdown.map((d) => ({
      date: new Date(d.date).toLocaleDateString("en-US",
        period === "week" ? { weekday: "short" } : { day: "numeric", month: "short" }
      ),
      amount: Number(d.totalAmount),
    })) || [];

  const pieData =
    activeSummary?.byCategory
      .filter((c) => Number(c.totalAmount) > 0)
      .map((c) => ({
        name: c.categoryName || "Other",
        value: Number(c.totalAmount),
        icon: c.categoryIcon,
      })) || [];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-2 border-expense border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
            <Wallet className="text-expense" size={28} />
            Expenses
          </h1>
          <p className="text-text-secondary text-sm mt-1">Track every penny</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-expense text-white font-medium hover:opacity-90 transition-opacity shadow-lg shadow-expense/20"
        >
          <Plus size={18} />
          Add Expense
        </button>
      </div>

      {/* Period Tabs */}
      <div className="flex gap-1 p-1 bg-bg-card rounded-xl border border-border w-fit">
        {(["today", "week", "month"] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize ${period === p ? "bg-expense/15 text-expense" : "text-text-secondary hover:text-text-primary"}`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Total Spent"
          value={`₹${(activeSummary?.totalAmount ?? 0).toLocaleString()}`}
          subtitle={`${activeSummary?.totalEntries ?? 0} transactions`}
          icon={Wallet}
          variant="expense"
        />
        <StatCard
          title="Average / Entry"
          value={`₹${(activeSummary?.averagePerEntry ?? 0).toLocaleString()}`}
          icon={TrendingUp}
          variant="accent"
        />
        <StatCard
          title="Today"
          value={`₹${(todaySummary?.totalAmount ?? 0).toLocaleString()}`}
          subtitle={`${todaySummary?.totalEntries ?? 0} items`}
          icon={TrendingDown}
          variant="warning"
        />
        <StatCard
          title="Categories"
          value={activeSummary?.byCategory.filter((c) => Number(c.totalAmount) > 0).length ?? 0}
          icon={PieChart}
          variant="success"
        />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Area Chart */}
        <div className="lg:col-span-2 bg-bg-card rounded-2xl border border-border p-5">
          <h3 className="text-sm font-semibold text-text-secondary mb-4 uppercase tracking-wider">
            Spending Trend
          </h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={chartData}>
                <XAxis dataKey="date" tick={{ fill: "#8888a0", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#55556a", fontSize: 11 }} axisLine={false} tickLine={false} width={50} />
                <Tooltip
                  contentStyle={{ background: "#1a1a26", border: "1px solid #2a2a3a", borderRadius: "12px", fontSize: "12px" }}
                  labelStyle={{ color: "#f0f0f5" }}
                  formatter={(value) => [`₹${Number(value ?? 0).toLocaleString()}`, "Spent"]}
                />
                <Area type="monotone" dataKey="amount" stroke="#f472b6" fill="url(#expAreaGrad)" strokeWidth={2} />
                <defs>
                  <linearGradient id="expAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f472b6" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#f472b6" stopOpacity={0} />
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-text-muted py-12 text-center">No data for this period</p>
          )}
        </div>

        {/* Pie Chart */}
        <div className="bg-bg-card rounded-2xl border border-border p-5">
          <h3 className="text-sm font-semibold text-text-secondary mb-4 uppercase tracking-wider">
            By Category
          </h3>
          {pieData.length > 0 ? (
            <div>
              <ResponsiveContainer width="100%" height={180}>
                <RPieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "#1a1a26", border: "1px solid #2a2a3a", borderRadius: "12px", fontSize: "12px" }}
                    formatter={(value) => [`₹${Number(value ?? 0).toLocaleString()}`, ""]}
                  />
                </RPieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2 max-h-36 overflow-y-auto">
                {pieData.slice(0, 6).map((c, i) => (
                  <div key={c.name} className="flex items-center gap-2 text-xs">
                    <div
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                    <span className="text-text-secondary truncate flex-1">{c.name}</span>
                    <span className="text-text-muted">₹{c.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-text-muted py-12 text-center">No data</p>
          )}
        </div>
      </div>

      {/* Payment Method Breakdown */}
      {activeSummary && activeSummary.byPaymentMethod.length > 0 && (
        <div className="bg-bg-card rounded-2xl border border-border p-5">
          <h3 className="text-sm font-semibold text-text-secondary mb-4 uppercase tracking-wider">
            Payment Methods
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {activeSummary.byPaymentMethod.map((pm) => (
              <div
                key={pm.paymentMethod}
                className="p-3 rounded-xl bg-bg-primary/40 border border-border/50"
              >
                <p className="text-sm font-medium">
                  {PAYMENT_LABELS[pm.paymentMethod || "other"] || pm.paymentMethod}
                </p>
                <p className="text-lg font-bold text-expense mt-1">
                  ₹{Number(pm.totalAmount).toLocaleString()}
                </p>
                <p className="text-xs text-text-muted">{pm.entryCount} txns</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Entries */}
      <div className="bg-bg-card rounded-2xl border border-border">
        <div className="p-5 border-b border-border">
          <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">
            Recent Transactions
          </h3>
        </div>
        {entries.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No expenses yet"
            description="Start tracking your expenses to see them here"
            action={{ label: "Add Expense", onClick: () => setShowModal(true) }}
          />
        ) : (
          <div className="divide-y divide-border">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-bg-card-hover transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-expense/10 flex items-center justify-center text-lg shrink-0">
                  {entry.categoryIcon || "💰"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">
                      ₹{Number(entry.amount).toLocaleString()}
                    </span>
                    {entry.categoryName && (
                      <span className="text-xs text-text-secondary px-2 py-0.5 rounded-full bg-bg-primary truncate">
                        {entry.categoryName}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    {entry.description && (
                      <p className="text-xs text-text-muted truncate">{entry.description}</p>
                    )}
                    {entry.merchant && (
                      <span className="text-xs text-text-muted flex items-center gap-0.5">
                        <ArrowUpRight size={10} />
                        {entry.merchant}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <span className="text-xs text-text-muted flex items-center gap-1">
                      <Clock size={12} />
                      {new Date(entry.spentAt).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                    {entry.paymentMethod && (
                      <span className="text-[10px] text-text-muted flex items-center gap-1 justify-end mt-0.5">
                        <CreditCard size={10} />
                        {entry.paymentMethod.replace("_", " ")}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="p-1.5 rounded-lg hover:bg-danger/10 text-text-muted hover:text-danger transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="💰 Add Expense">
        <div className="space-y-4">
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Amount (₹)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-4 py-3 bg-bg-input border border-border rounded-xl text-text-primary text-xl font-bold focus:border-expense focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Category</label>
            {categories.length > 0 ? (
              <div className="flex gap-2 flex-wrap mb-2">
                {categories.slice(0, 8).map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCategory(c.name)}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm border transition-all ${category === c.name ? "border-expense bg-expense/10 text-expense" : "border-border text-text-secondary hover:border-expense/30"}`}
                  >
                    {c.icon && <span>{c.icon}</span>}
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            ) : null}
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Type or select above"
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-expense focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Description</label>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="What was it for?"
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-expense focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Merchant (optional)</label>
            <input
              type="text"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder="e.g. Amazon, Swiggy"
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-expense focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Payment Method</label>
            <div className="flex gap-2 flex-wrap">
              {Object.entries(PAYMENT_LABELS).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setPayment(key)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${payment === key ? "border-expense bg-expense/10 text-expense" : "border-border text-text-secondary hover:border-expense/30"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={handleLog}
            disabled={!amount}
            className="w-full py-3 rounded-xl gradient-expense text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            Log ₹{amount || "0"} Expense
          </button>
        </div>
      </Modal>
    </div>
  );
}
