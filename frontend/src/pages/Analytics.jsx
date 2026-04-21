import { useState, useEffect } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Flame, Target, BookOpen, TrendingUp } from "lucide-react";
import api from "../api/client";
import HeatMap from "../components/HeatMap";

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-900 ring-1 ring-stone-700/50 rounded-xl px-3 py-2 shadow-xl text-xs">
      <p className="text-stone-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.value}{p.name === "accuracy" ? "%" : ""}
        </p>
      ))}
    </div>
  );
};

export default function Analytics() {
  const [stats, setStats] = useState(null);
  const [heatmap, setHeatmap] = useState([]);
  const [weakTopics, setWeakTopics] = useState([]);
  const [dailyActivity, setDailyActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/analytics/dashboard").catch(() => null),
      api.get("/analytics/heatmap?days=365").catch(() => []),
      api.get("/analytics/weak-topics?limit=8").catch(() => []),
      api.get("/analytics/daily-activity?days=30").catch(() => []),
    ]).then(([s, h, w, d]) => {
      setStats(s);
      setHeatmap(h || []);
      setWeakTopics(w || []);
      setDailyActivity(d || []);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      </div>
    );
  }

  const statCards = [
    { label: "Current streak", value: `${stats?.current_streak || 0} days`, icon: Flame, color: "text-orange-400", bg: "bg-orange-500/10" },
    { label: "Total reviewed", value: stats?.cards_reviewed_today || 0, sub: "today", icon: BookOpen, color: "text-blue-400", bg: "bg-blue-500/10" },
    { label: "Accuracy", value: `${stats?.accuracy_pct || 0}%`, sub: "last 30 days", icon: Target, color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { label: "Longest streak", value: `${stats?.longest_streak || 0} days`, icon: TrendingUp, color: "text-amber-400", bg: "bg-amber-500/10" },
  ];

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-stone-100">Analytics</h1>
        <p className="text-sm text-stone-500 mt-0.5">Track your learning performance</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((s) => (
          <div key={s.label} className="card">
            <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center mb-3`}>
              <s.icon size={17} className={s.color} />
            </div>
            <p className="font-display text-xl font-bold text-stone-100">{s.value}</p>
            <p className="text-xs text-stone-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Heatmap */}
      <div className="mb-8">
        <HeatMap data={heatmap} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Cards per day */}
        <div className="card">
          <h3 className="text-sm font-semibold text-stone-200 mb-4">Cards Reviewed (30 days)</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyActivity.slice(-30)} barSize={8}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292524" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "#78716c" }}
                  tickFormatter={(v) => v?.slice(8)}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 10, fill: "#78716c" }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="cards_reviewed" name="cards" fill="#e89b22" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Accuracy trend */}
        <div className="card">
          <h3 className="text-sm font-semibold text-stone-200 mb-4">Accuracy Trend</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyActivity.filter((d) => d.cards_reviewed > 0).slice(-30)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#292524" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "#78716c" }}
                  tickFormatter={(v) => v?.slice(8)}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 10, fill: "#78716c" }} domain={[0, 100]} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Line
                  dataKey="accuracy_pct"
                  name="accuracy"
                  stroke="#34d399"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: "#34d399" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Weak topics */}
      {weakTopics.length > 0 && (
        <div className="card">
          <h3 className="text-sm font-semibold text-stone-200 mb-4">Topics to Improve</h3>
          <div className="space-y-3">
            {weakTopics.map((t) => (
              <div key={t.topic} className="flex items-center gap-4">
                <span className="text-sm text-stone-300 min-w-[140px] truncate">{t.topic}</span>
                <div className="flex-1 h-2 bg-stone-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${t.accuracy_pct}%`,
                      backgroundColor: t.accuracy_pct >= 80 ? "#34d399" : t.accuracy_pct >= 50 ? "#fbbf24" : "#f87171",
                    }}
                  />
                </div>
                <span className="text-xs text-stone-500 w-12 text-right">{t.accuracy_pct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
