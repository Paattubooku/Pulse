"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api-client";
import StatCard from "@/components/stat-card";
import WaterRing from "@/components/water-ring";
import Modal from "@/components/modal";
import EmptyState from "@/components/empty-state";
import {
  Droplets,
  Plus,
  Trash2,
  Clock,
  TrendingUp,
  Target,
  Activity,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface WaterEntry {
  id: string;
  amountMl: number;
  beverageType: string;
  notes: string | null;
  loggedAt: string;
}

interface WaterSummary {
  totalMl: number;
  totalEntries: number;
  averageMlPerEntry: number;
  breakdown: Array<{ beverageType: string; totalMl: string; entryCount: number }>;
  dailyBreakdown: Array<{ date: string; totalMl: string; entryCount: number }>;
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

export default function WaterPage() {
  const [entries, setEntries] = useState<WaterEntry[]>([]);
  const [todaySummary, setTodaySummary] = useState<WaterSummary | null>(null);
  const [weeklySummary, setWeeklySummary] = useState<WaterSummary | null>(null);
  const [monthlySummary, setMonthlySummary] = useState<WaterSummary | null>(null);
  const [waterGoal, setWaterGoal] = useState(3000);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"today" | "week" | "month">("today");

  // Form
  const [ml, setMl] = useState(250);
  const [btype, setBtype] = useState("water");
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    try {
      const [ent, ts, ws, ms, st] = await Promise.all([
        api.getWater("limit=20"),
        api.getWaterSummary("today"),
        api.getWaterSummary("week"),
        api.getWaterSummary("month"),
        api.getSettings(),
      ]);
      if (ent.success) setEntries((ent.data as WaterEntry[]) || []);
      if (ts.success) setTodaySummary(ts.data as WaterSummary);
      if (ws.success) setWeeklySummary(ws.data as WaterSummary);
      if (ms.success) setMonthlySummary(ms.data as WaterSummary);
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

  const handleLog = async () => {
    await api.logWater({ amount_ml: ml, beverage_type: btype, notes: notes || undefined });
    setShowModal(false);
    setNotes("");
    load();
  };

  const handleDelete = async (id: string) => {
    await api.deleteWater(id);
    load();
  };

  const activeSummary = period === "today" ? todaySummary : period === "week" ? weeklySummary : monthlySummary;
  const chartData = (period === "week" ? weeklySummary : monthlySummary)?.dailyBreakdown.map((d) => ({
    date: new Date(d.date).toLocaleDateString("en-US", period === "week" ? { weekday: "short" } : { day: "numeric", month: "short" }),
    ml: Number(d.totalMl),
  })) || [];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 rounded-full border-2 border-water border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
            <Droplets className="text-water" size={28} />
            Water Tracker
          </h1>
          <p className="text-text-secondary text-sm mt-1">Stay hydrated, stay healthy</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-water text-white font-medium hover:opacity-90 transition-opacity shadow-lg shadow-water/20"
        >
          <Plus size={18} />
          Log Water
        </button>
      </div>

      {/* Period Tabs */}
      <div className="flex gap-1 p-1 bg-bg-card rounded-xl border border-border w-fit">
        {(["today", "week", "month"] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize ${period === p ? "bg-water/15 text-water" : "text-text-secondary hover:text-text-primary"}`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Total Intake"
          value={
            (activeSummary?.totalMl ?? 0) >= 1000
              ? `${((activeSummary?.totalMl ?? 0) / 1000).toFixed(1)}L`
              : `${activeSummary?.totalMl ?? 0}ml`
          }
          subtitle={`${activeSummary?.totalEntries ?? 0} entries`}
          icon={Droplets}
          variant="water"
        />
        <StatCard
          title="Average / Entry"
          value={`${activeSummary?.averageMlPerEntry ?? 0}ml`}
          icon={Activity}
          variant="accent"
        />
        <StatCard
          title="Goal Progress"
          value={`${Math.round(((todaySummary?.totalMl ?? 0) / waterGoal) * 100)}%`}
          subtitle={`${waterGoal}ml target`}
          icon={Target}
          variant="success"
        />
        <StatCard
          title="Most Popular"
          value={
            activeSummary?.breakdown?.[0]?.beverageType
              ? activeSummary.breakdown.reduce((a, b) => (Number(b.totalMl) > Number(a.totalMl) ? b : a)).beverageType
              : "—"
          }
          icon={TrendingUp}
          variant="warning"
        />
      </div>

      {/* Ring + Chart Row */}
      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Ring */}
        <div className="bg-bg-card rounded-2xl border border-border p-6 glow-water flex flex-col items-center justify-center">
          <WaterRing current={todaySummary?.totalMl ?? 0} goal={waterGoal} size={200} />
          <p className="text-xs text-text-muted mt-4">Today&apos;s Progress</p>
        </div>

        {/* Chart */}
        <div className="lg:col-span-2 bg-bg-card rounded-2xl border border-border p-5">
          <h3 className="text-sm font-semibold text-text-secondary mb-4 uppercase tracking-wider">
            {period === "week" ? "This Week" : "This Month"} Trend
          </h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <XAxis dataKey="date" tick={{ fill: "#8888a0", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#55556a", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
                <Tooltip
                  contentStyle={{ background: "#1a1a26", border: "1px solid #2a2a3a", borderRadius: "12px", fontSize: "12px" }}
                  labelStyle={{ color: "#f0f0f5" }}
                />
                <Bar dataKey="ml" fill="url(#waterBarGrad)" radius={[6, 6, 0, 0]} />
                <defs>
                  <linearGradient id="waterBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#0284c7" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-text-muted py-12 text-center">No data for this period</p>
          )}
        </div>
      </div>

      {/* Recent Entries */}
      <div className="bg-bg-card rounded-2xl border border-border">
        <div className="p-5 border-b border-border">
          <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">
            Recent Entries
          </h3>
        </div>
        {entries.length === 0 ? (
          <EmptyState
            icon={Droplets}
            title="No entries yet"
            description="Start logging your water intake to see it here"
            action={{ label: "Log Water", onClick: () => setShowModal(true) }}
          />
        ) : (
          <div className="divide-y divide-border">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-bg-card-hover transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-water/10 flex items-center justify-center text-lg shrink-0">
                  {BEVERAGE_ICONS[entry.beverageType] || "💧"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{entry.amountMl}ml</span>
                    <span className="capitalize text-xs text-text-secondary px-2 py-0.5 rounded-full bg-bg-primary">
                      {entry.beverageType}
                    </span>
                  </div>
                  {entry.notes && (
                    <p className="text-xs text-text-muted truncate">{entry.notes}</p>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-text-muted flex items-center gap-1">
                    <Clock size={12} />
                    {new Date(entry.loggedAt).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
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

      {/* Log Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="💧 Log Water Intake">
        <div className="space-y-4">
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Amount (ml)</label>
            <div className="flex gap-2 flex-wrap mb-3">
              {[100, 200, 250, 350, 500, 750, 1000].map((v) => (
                <button
                  key={v}
                  onClick={() => setMl(v)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${ml === v ? "border-water bg-water/10 text-water" : "border-border text-text-secondary hover:border-water/30"}`}
                >
                  {v}ml
                </button>
              ))}
            </div>
            <input
              type="number"
              value={ml}
              onChange={(e) => setMl(Number(e.target.value))}
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-water focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Beverage</label>
            <div className="grid grid-cols-4 gap-2">
              {Object.entries(BEVERAGE_ICONS).map(([key, icon]) => (
                <button
                  key={key}
                  onClick={() => setBtype(key)}
                  className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border text-xs transition-all ${btype === key ? "border-water bg-water/10" : "border-border hover:border-water/30"}`}
                >
                  <span className="text-lg">{icon}</span>
                  <span className="capitalize text-text-secondary">{key}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-text-muted uppercase tracking-wider block mb-2">Notes (optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. After workout"
              className="w-full px-4 py-2.5 bg-bg-input border border-border rounded-xl text-text-primary focus:border-water focus:outline-none"
            />
          </div>
          <button
            onClick={handleLog}
            className="w-full py-3 rounded-xl gradient-water text-white font-semibold hover:opacity-90 transition-opacity"
          >
            Log {ml}ml of {btype}
          </button>
        </div>
      </Modal>
    </div>
  );
}
