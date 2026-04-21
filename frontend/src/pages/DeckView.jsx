import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Play, Plus, Trash2, Search } from "lucide-react";
import api from "../api/client";
import Toast from "../components/Toast";

export default function DeckView() {
  const { deckId } = useParams();
  const navigate = useNavigate();
  const [deck, setDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newFront, setNewFront] = useState("");
  const [newBack, setNewBack] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchDeck();
  }, [deckId]);

  const fetchDeck = async () => {
    try {
      const [d, c] = await Promise.all([
        api.get(`/decks/${deckId}`),
        api.get(`/cards/deck/${deckId}`),
      ]);
      setDeck(d);
      setCards(c || []);
    } catch {
      setToast({ message: "Failed to load deck", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const addCard = async () => {
    if (!newFront.trim() || !newBack.trim()) return;
    try {
      await api.post(`/cards/deck/${deckId}`, { front: newFront, back: newBack });
      setNewFront("");
      setNewBack("");
      setShowAdd(false);
      fetchDeck();
      setToast({ message: "Card added", type: "success" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    }
  };

  const deleteCard = async (cardId) => {
    if (!confirm("Delete this card?")) return;
    try {
      await api.delete(`/cards/${cardId}`);
      fetchDeck();
    } catch {}
  };

  const stateLabel = (state) => {
    if (state === 0) return { text: "New", cls: "badge-blue" };
    if (state === 1) return { text: "Learning", cls: "badge-amber" };
    if (state === 2) return { text: "Review", cls: "badge-green" };
    return { text: "Relearning", cls: "badge-red" };
  };

  const filtered = cards.filter(
    (c) =>
      c.front.toLowerCase().includes(search.toLowerCase()) ||
      c.back.toLowerCase().includes(search.toLowerCase()) ||
      c.topic.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate("/decks")} className="btn-ghost p-2">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-xl font-bold text-stone-100 truncate">{deck?.name}</h1>
          <p className="text-xs text-stone-500">{cards.length} cards · {deck?.mastery_pct || 0}% mastered</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-secondary text-xs">
          <Plus size={14} /> Add Card
        </button>
        <button onClick={() => navigate(`/study/${deckId}`)} className="btn-primary text-xs">
          <Play size={14} /> Study
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search cards..."
          className="input pl-10"
        />
      </div>

      {/* Add card modal */}
      {showAdd && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
          <div className="card w-full max-w-md mx-4 p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-bold mb-4">Add Card</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-400 mb-1">Question (Front)</label>
                <textarea value={newFront} onChange={(e) => setNewFront(e.target.value)} placeholder="What is...?" className="input min-h-[80px] resize-none" autoFocus />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-400 mb-1">Answer (Back)</label>
                <textarea value={newBack} onChange={(e) => setNewBack(e.target.value)} placeholder="The answer is..." className="input min-h-[80px] resize-none" />
              </div>
            </div>
            <div className="flex gap-2 justify-end mt-4">
              <button onClick={() => setShowAdd(false)} className="btn-ghost text-sm">Cancel</button>
              <button onClick={addCard} className="btn-primary text-sm">Add Card</button>
            </div>
          </div>
        </div>
      )}

      {/* Cards list */}
      {filtered.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-stone-400">{search ? "No cards match your search" : "No cards in this deck"}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((card, i) => {
            const sl = stateLabel(card.state);
            return (
              <div key={card.id} className="card card-hover flex items-start gap-4 group">
                <span className="text-xs text-stone-600 font-mono pt-1 w-6 shrink-0">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-stone-200 font-medium mb-1 line-clamp-2">{card.front}</p>
                  <p className="text-xs text-stone-500 line-clamp-1">{card.back}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`badge ${sl.cls}`}>{sl.text}</span>
                  <span className="badge badge-stone">{card.topic}</span>
                  <button onClick={() => deleteCard(card.id)} className="opacity-0 group-hover:opacity-100 p-1 text-stone-600 hover:text-red-400 transition-all">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
