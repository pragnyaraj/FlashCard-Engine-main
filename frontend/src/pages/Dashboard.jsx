import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Flame, BookOpen, Target, Clock, ArrowRight, TrendingUp } from "lucide-react";
import api from "../api/client";
import useAuth from "../store/useAuth";
import ProgressRing from "../components/ProgressRing";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/analytics/dashboard").catch(() => null),
      api.get("/decks").catch(() => []),
    ]).then(([s, d]) => {
      setStats(s);
      setDecks(d || []);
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

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const statCards = [
    { label: "Study streak", value: `${stats?.current_streak || 0}d`, icon: Flame, color: "text-orange-400", bg: "bg-orange-500/10" },
    { label: "Reviewed today", value: stats?.cards_reviewed_today || 0, icon: BookOpen, color: "text-blue-400", bg: "bg-blue-500/10" },
    { label: "Accuracy", value: `${stats?.accuracy_pct || 0}%`, icon: Target, color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { label: "Due now", value: stats?.due_today || 0, icon: Clock, color: "text-amber-400", bg: "bg-amber-500/10" },
  ];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-stone-100">
          {greeting()}, {user?.display_name?.split(" ")[0]}
        </h1>
        <p className="text-sm text-stone-500 mt-1">Here's your learning progress</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((s) => (
          <div key={s.label} className="card card-hover">
            <div className="flex items-start justify-between mb-3">
              <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center`}>
                <s.icon size={17} className={s.color} />
              </div>
              <TrendingUp size={14} className="text-stone-700" />
            </div>
            <p className="font-display text-2xl font-bold text-stone-100">{s.value}</p>
            <p className="text-xs text-stone-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Progress overview */}
      {stats && stats.total_cards > 0 && (
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-stone-200">Overall Progress</h2>
            <button onClick={() => navigate("/analytics")} className="btn-ghost text-xs">
              View details <ArrowRight size={12} />
            </button>
          </div>
          <div className="flex items-center gap-8">
            <ProgressRing value={stats.mastered} max={stats.total_cards} size={80} strokeWidth={7} />
            <div className="flex-1 grid grid-cols-3 gap-4">
              {[
                { label: "Mastered", val: stats.mastered, color: "bg-emerald-400" },
                { label: "Learning", val: stats.learning, color: "bg-amber-400" },
                { label: "New", val: stats.new_cards, color: "bg-stone-500" },
              ].map((p) => (
                <div key={p.label}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-2 h-2 rounded-full ${p.color}`} />
                    <span className="text-xs text-stone-500">{p.label}</span>
                  </div>
                  <span className="font-display text-lg font-bold text-stone-200">{p.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recent decks */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-stone-200">Your Decks</h2>
          <button onClick={() => navigate("/decks")} className="btn-ghost text-xs">
            View all <ArrowRight size={12} />
          </button>
        </div>

        {decks.length === 0 ? (
          <div className="card text-center py-12">
            <div className="text-4xl mb-3">📚</div>
            <p className="text-stone-400 mb-4">No decks yet. Upload a PDF to get started!</p>
            <button onClick={() => navigate("/decks?upload=true")} className="btn-primary text-sm">
              Upload your first PDF
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {decks.slice(0, 6).map((deck) => (
              <div key={deck.id} className="card card-hover cursor-pointer" onClick={() => navigate(`/decks/${deck.id}`)}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-medium text-stone-200 text-sm line-clamp-1">{deck.name}</h3>
                    <p className="text-xs text-stone-500 mt-0.5">{deck.total_cards} cards</p>
                  </div>
                  <ProgressRing value={deck.mastered || 0} max={deck.total_cards || 1} size={40} strokeWidth={4} />
                </div>

                <div className="flex items-center gap-2 mb-3">
                  {deck.due_today > 0 && <span className="badge badge-amber">{deck.due_today} due</span>}
                  {deck.new_cards > 0 && <span className="badge badge-blue">{deck.new_cards} new</span>}
                </div>

                {/* Mini bar */}
                <div className="h-1.5 bg-stone-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-accent-500 to-amber-400 rounded-full transition-all duration-700"
                    style={{ width: `${deck.mastery_pct || 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
