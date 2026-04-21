import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, BarChart3, RotateCcw } from "lucide-react";
import api from "../api/client";
import FlashCard from "../components/FlashCard";
import StudyRating from "../components/StudyRating";
import Toast from "../components/Toast";

export default function Study() {
  const { deckId } = useParams();
  const navigate = useNavigate();
  const [deck, setDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(false);
  const [toast, setToast] = useState(null);
  const [sessionStats, setSessionStats] = useState({ total: 0, correct: 0 });

  useEffect(() => {
    loadSession();
  }, [deckId]);

  const loadSession = async () => {
    try {
      const [d, due] = await Promise.all([
        api.get(`/decks/${deckId}`),
        api.get(`/study/due/${deckId}?limit=30`),
      ]);
      setDeck(d);
      if (!due || due.length === 0) {
        setDone(true);
        setCards([]);
      } else {
        setCards(due);
        setCardIdx(0);
        setFlipped(false);
        setDone(false);
      }
    } catch {
      setToast({ message: "Failed to load study session", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleRate = useCallback(async (ratingValue) => {
    if (rating) return;
    setRating(true);

    try {
      await api.post("/study/review", {
        card_id: cards[cardIdx].id,
        rating: ratingValue,
      });
      setSessionStats((s) => ({
        total: s.total + 1,
        correct: s.correct + (ratingValue >= 3 ? 1 : 0),
      }));
    } catch {}

    if (cardIdx + 1 >= cards.length) {
      setDone(true);
    } else {
      setFlipped(false);
      setTimeout(() => {
        setCardIdx((i) => i + 1);
        setRating(false);
      }, 250);
    }
  }, [cardIdx, cards, rating]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (done) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!flipped) setFlipped(true);
      }
      if (flipped && ["1", "2", "3", "4"].includes(e.key)) {
        handleRate(parseInt(e.key));
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [flipped, done, handleRate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      </div>
    );
  }

  // Session complete
  if (done) {
    const accuracy = sessionStats.total > 0
      ? Math.round((sessionStats.correct / sessionStats.total) * 100)
      : 0;

    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="card text-center max-w-md w-full p-10 animate-slide-up">
          <div className="text-6xl mb-4">{cards.length === 0 ? "🌟" : "🎉"}</div>
          <h2 className="font-display text-2xl font-bold text-stone-100 mb-2">
            {cards.length === 0 ? "All caught up!" : "Session Complete"}
          </h2>
          <p className="text-sm text-stone-400 mb-6">
            {cards.length === 0
              ? "No cards due right now. Come back later!"
              : `You reviewed ${sessionStats.total} cards with ${accuracy}% accuracy`}
          </p>

          {sessionStats.total > 0 && (
            <div className="flex justify-center gap-6 mb-8">
              <div className="text-center">
                <p className="font-display text-2xl font-bold text-emerald-400">{sessionStats.correct}</p>
                <p className="text-xs text-stone-500">Correct</p>
              </div>
              <div className="text-center">
                <p className="font-display text-2xl font-bold text-red-400">{sessionStats.total - sessionStats.correct}</p>
                <p className="text-xs text-stone-500">Missed</p>
              </div>
              <div className="text-center">
                <p className="font-display text-2xl font-bold text-accent-400">{accuracy}%</p>
                <p className="text-xs text-stone-500">Accuracy</p>
              </div>
            </div>
          )}

          <div className="flex gap-3 justify-center">
            <button onClick={() => navigate("/analytics")} className="btn-secondary text-sm">
              <BarChart3 size={14} /> Analytics
            </button>
            <button onClick={() => { setLoading(true); loadSession(); }} className="btn-secondary text-sm">
              <RotateCcw size={14} /> Study Again
            </button>
            <button onClick={() => navigate("/decks")} className="btn-primary text-sm">
              Back to Decks
            </button>
          </div>
        </div>
      </div>
    );
  }

  const card = cards[cardIdx];
  if (!card) return null;

  const progressPct = ((cardIdx) / cards.length) * 100;

  return (
    <div className="animate-fade-in">
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      {/* Top bar */}
      <div className="flex items-center justify-between mb-2">
        <button onClick={() => navigate(`/decks/${deckId}`)} className="btn-ghost text-xs">
          <ArrowLeft size={14} /> Exit
        </button>
        <div className="flex items-center gap-2">
          <span className="font-display font-bold text-accent-400 text-lg">{cardIdx + 1}</span>
          <span className="text-stone-600">/</span>
          <span className="text-stone-500 text-sm">{cards.length}</span>
        </div>
        <span className="text-xs text-stone-500 truncate max-w-[160px]">{deck?.name}</span>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-stone-800 rounded-full mb-10 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-accent-500 to-amber-400 rounded-full transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Card */}
      <div className="max-w-2xl mx-auto space-y-8">
        <FlashCard card={card} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />

        {flipped ? (
          <StudyRating onRate={handleRate} disabled={rating} />
        ) : (
          <button onClick={() => setFlipped(true)} className="btn-secondary mx-auto flex text-sm py-3 px-8">
            Reveal Answer
            <kbd className="ml-3 text-[10px] px-1.5 py-0.5 rounded bg-stone-800 text-stone-500 font-mono">Space</kbd>
          </button>
        )}
      </div>
    </div>
  );
}
