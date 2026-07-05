"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api-client";
import StatCard from "@/components/stat-card";
import WaterRing from "@/components/water-ring";
import {
  Droplets,
  Wallet,
  TrendingUp,
  Target,
  Zap,
  Coffee,
  GlassWater,
  Plus,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import Modal from "@/components/modal";

interface WaterSummary {
  totalMl: number;
  totalEntries: number;
  averageMlPerEntry: number;
  breakdown: Array<{ beverageType: string; totalMl: string; entryCount: number }>;
  dailyBreakdown: Array<{ date: string; totalMl: string; entryCount: number }>;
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
  dailyBreakdown: Array<{ date: string; totalAmount: string; entryCount: number }>;
}

const BEVERAGE_ICONS: Record<string, string> = {
  water: "💧",
  tea: "🍵",
  coffee: "☕",
  juice: "🧃",
  soda: "🥤",
  milk: "🥛",
  smoothie: "🥤",
  other: "🫗",
};

const QUICK_WATER = [
  { ml: 250, label: "Glass", icon: GlassWater },
  { ml: 500, label: "Bottle", icon: Droplets },
  { ml: 150, label: "Coffee", icon: Coffee },
  { ml: 350, label: "Custom", icon: Zap },
];

export default function DashboardPage() {
  const [waterSummary, setWaterSummary] = useState<WaterSummary | null>(null);
  const [weeklyWater, setWeeklyWater] = useState<WaterSummary | null>(null);
  const [expenseSummary, setExpenseSummary] = useState<ExpenseSummary | null>(null);
  const [monthlyExpense, setMonthlyExpense] = useState<ExpenseSummary | null>(null);
  const [waterGoal, setWaterGoal] = useState(3000);
  const [showWaterModal, setShowWaterModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Quick water log form
  const [waterMl, setWaterMl] = useState(250);
  const [waterType, setWaterType] = useState("water");

  // Quick expense form
  const [expAmount, setExpAmount] = useState("");
  const [expCategory, setExpCategory] = useState("");
  const [expDesc, setExpDesc] = useState("");
  const [expPayment, setExpPayment] = useState("upi");

  const load = useCallback(async () => {
    try {
      const [ws, ww, es, me, st] = await Promise.all([
        api.getWaterSummary("today"),
        api.getWaterSummary("week"),
        api.getExpenseSummary("today"),
        api.getExpenseSummary("month"),
        api.getSettings(),
      ]);
      if (ws.success) setWaterSummary(ws.data as WaterSummary);
      if (ww.success) setWeeklyWater(ww.data as WaterSummary);
      if (es.success) setExpenseSummary(es.data as ExpenseSummary);
      if (me.success) setMonthlyExpense(me.data as ExpenseSummary);
      if (st.success) {
        const settings = st.data as { map: Record<string, string> };
        if (settings.map?.daily_water_goal_ml) {
          setWaterGoal(Number(settings.map.daily_water_goal_ml));
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleLogWater = async () => {
    await api.logWater({ amount_ml: waterMl, beverage_type: waterType });
    setShowWaterModal(false);
    load();
  };

  const handleLogExpense = async () => {
    if (!expAmount) return;
    await api.logExpense({
      amount: parseFloat(expAmount),
      category_name: expCategory || undefined,
      description: expDesc || undefined,
      payment_method: expPayment,
    });
    setShowExpenseModal(false);
    setExpAmount("");
    setExpCategory("");
    setExpDesc("");
    load();
  };

  const quickLogWater = async (ml: number, type = "water") => {
    await api.logWater({ amount_ml: ml, beverage_type: type });
    load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  const todayWater = waterSummary?.totalMl ?? 0;
  const todayExpense = expenseSummary?.totalAmount ?? 0;
  const monthExpense = monthlyExpense?.totalAmount ?? 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-text-secondary text-sm mt-1">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowWaterModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-water text-white text-sm font-medium hover:opacity-90 transition-opacity shadow-lg shadow-water/20"
          >
            <Droplets size={16} />
            <span className="hidden sm:inline">Log Water</span>
            <Plus size={14} />
          </button>
          <button
            onClick={() => setShowExpenseModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-expense text-white text-sm font-medium hover:opacity-90 transition-opacity shadow-lg shadow-expense/20"
          >
            <Wallet size={16} />
            <span className="hidden sm:inline">Log Expense</span>
            <Plus size={14} />
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Today's Water"
          value={todayWater >= 1000 ? `${(todayWater / 1000).toFixed(1)}L` : `${todayWater}ml`}
          subtitle={`${waterSummary?.totalEntries ?? 0} entries`}
          icon={Droplets}
          variant="water"
        />
        <StatCard
          title="Today's Spend"
          value={`₹${todayExpense.toLocaleString()}`}
          subtitle={`${expenseSummary?.totalEntries ?? 0} transactions`}
          icon={Wallet}
          variant="expense"
        />
        <StatCard
          title="Monthly Spend"
          value={`₹${monthExpense.toLocaleString()}`}
          subtitle={`${monthlyExpense?.totalEntries ?? 0} total`}
          icon={TrendingUp}
          variant="accent"
        />
        <StatCard
          title="Water Goal"
          value={`${Math.round((todayWater / waterGoal) * 100)}%`}
          subtitle={`Target: ${waterGoal >= 1000 ? `${(waterGoal / 1000).toFixed(1)}L` : `${waterGoal}ml`}`}
          icon={Target}
          variant="success"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Water Ring + Quick Actions */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-bg-card rounded-2xl border border-border p-6 glow-water">
            <h3 className="text-sm font-semibold text-text-secondary mb-4 uppercase tracking-wider">
              Hydration
            </h3>
            <div className="flex justify-center mb-5">
              <WaterRing current={todayWater} goal={waterGoal} size={170} />
            </div>
            <div className="grid grid-cols-4 gap-2">
              {QUICK_WATER.map((q) => {
                const Icon = q.icon;
                return (
                  <button
                    key={q.label}
                    onClick={() => quickLogWater(q.ml, q.label === "Coffee" ? "coffee" : "water")}
                    className="flex flex-col items-center gap-1 py-2.5 rounded-xl bg-bg-primary/50 hover:bg-water/10 border border-transparent hover:border-water/20 transition-all text-center"
                  >
                    <Icon size={16} className="text-water" />
                    <span className="text-[10px] text-text-secondary">{q.ml}ml</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Beverage Breakdown */}
          {waterSummary && waterSummary.breakdown.length > 0 && (
            <div className="bg-bg-card rounded-2xl border border-border p-5">
              <h3 className="text-sm font-semibold text-text-secondary mb-3 uppercase tracking-wider">
                Beverage Mix
              </h3>
              <div className="space-y-2">
                {waterSummary.breakdown.map((b) => {
                  const pct = Math.round(
                    (Number(b.totalMl) / todayWater) * 100
                  );
                  return (
                    <div key={b.beverageType} className="flex items-center gap-3">
                      <span className="text-lg">{BEVERAGE_ICONS[b.beverageType] || "🫗"}</span>
                      <div className="flex-1">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="capitalize text-text-primary">{b.beverageType}</span>
                          <span className="text-text-muted">{Number(b.totalMl)}ml</span>
                        </div>
                        <div className="h-1.5 bg-bg-primary rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full gradient-water transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Charts Column */}
        <div className="lg:col-span-2 space-y-4">
          {/* Weekly Water Chart */}
          <div className="bg-bg-card rounded-2xl border border-border p-5">
            <h3 className="text-sm font-semibold text-text-secondary mb-4 uppercase tracking-wider">
              Weekly Water Intake
            </h3>
            {weeklyWater && weeklyWater.dailyBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={weeklyWater.dailyBreakdown.map((d) => ({
                  date: new Date(d.date).toLocaleDateString("en-US", { weekday: "short" }),
                  ml: Number(d.totalMl),
                }))}>
                  <XAxis dataKey="date" tick={{ fill: "#8888a0", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#55556a", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip
                    contentStyle={{ background: "#1a1a26", border: "1px solid #2a2a3a", borderRadius: "12px", fontSize: "12px" }}
                    labelStyle={{ color: "#f0f0f5" }}
                    itemStyle={{ color: "#38bdf8" }}
                  />
                  <Bar dataKey="ml" fill="url(#barWater)" radius={[6, 6, 0, 0]} />
                  <defs>
                    <linearGradient id="barWater" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#0284c7" />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-text-muted py-8 text-center">No data yet this week</p>
            )}
          </div>

          {/* Monthly Expense Chart */}
          <div className="bg-bg-card rounded-2xl border border-border p-5">
            <h3 className="text-sm font-semibold text-text-secondary mb-4 uppercase tracking-wider">
              Monthly Expenses
            </h3>
            {monthlyExpense && monthlyExpense.dailyBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={monthlyExpense.dailyBreakdown.map((d) => ({
                  date: new Date(d.date).toLocaleDateString("en-US", { day: "numeric", month: "short" }),
                  amount: Number(d.totalAmount),
                }))}>
                  <XAxis dataKey="date" tick={{ fill: "#8888a0", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#55556a", fontSize: 11 }} axisLine={false} tickLine={false} width={50} />
                  <Tooltip
                    contentStyle={{ background: "#1a1a26", border: "1px solid #2a2a3a", borderRadius: "12px", fontSize: "12px" }}
                    labelStyle={{ color: "#f0f0f5" }}
                    formatter={(value) => [`₹${Number(value ?? 0).toLocaleString()}`, "Spent"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#f472b6"
                    fill="url(#areaExpense)"
                    strokeWidth={2}
                  />
                  <defs>
                    <linearGradient id="areaExpense" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f472b6" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#f472b6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-text-muted py-8 text-center">No expenses this month</p>
            )}
          </div>

          {/* Category Breakdown */}
          {monthlyExpense && monthlyExpense.byCategory.length > 0 && (
            <div className="bg-bg-card rounded-2xl border border-border p-5">
              <h3 className="text-sm font-semibold text-text-secondary mb-4 uppercase tracking-wider">
                Spending by Category
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {monthlyExpense.byCategory
                  .sort((a, b) => Number(b.totalAmount) - Number(a.totalAmount))
                  .slice(0, 8)
                  .map((c, i) => {
                    const pct = Math.round(
                      (Number(c.totalAmount) / monthExpense) * 100
                    );
                    const colors = [
                      "#f472b6", "#38bdf8", "#34d399", "#fbbf24",
                      "#818cf8", "#f87171", "#a78bfa", "#fb923c",
                    ];
                    return (
                      <div
                        key={c.categoryName || i}
                        className="flex items-center gap-3 p-3 rounded-xl bg-bg-primary/40"
                      >
                        <span className="text-xl">{c.categoryIcon || "📦"}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-text-primary truncate">
                              {c.categoryName || "Uncategorized"}
                            </span>
                            <span className="text-text-muted ml-2">₹{Number(c.totalAmount).toLocaleString()}</span>
                          </div>
                          <div className="h-1.5 bg-bg-card rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%`, backgroundColor: colors[i % colors.length] }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Water Modal */}
      <Modal open={showWaterModal} onClose={() => setShowWaterModal(false)} title="💧 Log Water">
        <div className="space-y-4">
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Amount (ml)</label>
            <div className="flex gap-2 flex-wrap mb-2">
              {[100, 200, 250, 350, 500, 750].map((v) => (
                <button
                  key={v}
                  onClick={() => setWaterMl(v)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${waterMl === v ? "border-water bg-water/10 text-water" : "border-border text-text-secondary hover:border-water/30"}`}
                >
                  {v}ml
                </button>
              ))}
            </div>
            <input
              type="number"
              value={waterMl}
              onChange={(e) => setWaterMl(Number(e.target.value))}
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-water focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Type</label>
            <div className="grid grid-cols-4 gap-2">
              {Object.entries(BEVERAGE_ICONS).map(([key, icon]) => (
                <button
                  key={key}
                  onClick={() => setWaterType(key)}
                  className={`flex flex-col items-center gap-1 py-2 rounded-xl border text-xs transition-all ${waterType === key ? "border-water bg-water/10" : "border-border hover:border-water/30"}`}
                >
                  <span className="text-lg">{icon}</span>
                  <span className="capitalize text-text-secondary">{key}</span>
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={handleLogWater}
            className="w-full py-3 rounded-xl gradient-water text-white font-semibold hover:opacity-90 transition-opacity"
          >
            Log {waterMl}ml of {waterType}
          </button>
        </div>
      </Modal>

      {/* Expense Modal */}
      <Modal open={showExpenseModal} onClose={() => setShowExpenseModal(false)} title="💰 Log Expense">
        <div className="space-y-4">
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Amount (₹)</label>
            <input
              type="number"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary text-lg focus:border-expense focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Category</label>
            <input
              type="text"
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              placeholder="e.g. Food, Transport"
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-expense focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Description</label>
            <input
              type="text"
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              placeholder="What was it for?"
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-expense focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Payment</label>
            <div className="flex gap-2 flex-wrap">
              {[
                { key: "upi", label: "UPI" },
                { key: "cash", label: "Cash" },
                { key: "credit_card", label: "Credit" },
                { key: "debit_card", label: "Debit" },
                { key: "wallet", label: "Wallet" },
              ].map((p) => (
                <button
                  key={p.key}
                  onClick={() => setExpPayment(p.key)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${expPayment === p.key ? "border-expense bg-expense/10 text-expense" : "border-border text-text-secondary hover:border-expense/30"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={handleLogExpense}
            disabled={!expAmount}
            className="w-full py-3 rounded-xl gradient-expense text-white font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            Log ₹{expAmount || "0"} Expense
          </button>
        </div>
      </Modal>
    </div>
  );
}
