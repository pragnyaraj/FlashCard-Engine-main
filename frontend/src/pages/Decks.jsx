import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, Upload, FolderPlus, Trash2, Play, MoreHorizontal, X, FileText } from "lucide-react";
import api from "../api/client";
import ProgressRing from "../components/ProgressRing";
import Toast from "../components/Toast";

export default function Decks() {
  const [decks, setDecks] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [showNewDeck, setShowNewDeck] = useState(false);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [newDeckName, setNewDeckName] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [toast, setToast] = useState(null);
  const [searchParams] = useSearchParams();
  const fileRef = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
    if (searchParams.get("upload") === "true") setShowUpload(true);
  }, []);

  const fetchData = async () => {
    try {
      const [d, f] = await Promise.all([
        api.get("/decks"),
        api.get("/folders"),
      ]);
      setDecks(d || []);
      setFolders(f || []);
    } catch {} finally {
      setLoading(false);
    }
  };

  const handleUpload = async (file) => {
    if (!file?.name?.endsWith(".pdf")) {
      setToast({ message: "Only PDF files are supported", type: "error" });
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    const iv = setInterval(() => setUploadProgress((p) => Math.min(p + 3, 85)), 400);

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post("/cards/generate", fd);
      clearInterval(iv);
      setUploadProgress(100);
      setTimeout(() => {
        setUploading(false);
        setShowUpload(false);
        setUploadProgress(0);
        setToast({ message: `${res.cards_generated} cards generated!`, type: "success" });
        fetchData();
      }, 600);
    } catch (err) {
      clearInterval(iv);
      setUploading(false);
      setUploadProgress(0);
      setToast({ message: err.message || "Upload failed", type: "error" });
    }
  };

  const createDeck = async () => {
    if (!newDeckName.trim()) return;
    try {
      await api.post("/decks", { name: newDeckName });
      setNewDeckName("");
      setShowNewDeck(false);
      fetchData();
      setToast({ message: "Deck created", type: "success" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    }
  };

  const createFolder = async () => {
    if (!newFolderName.trim()) return;
    try {
      await api.post("/folders", { name: newFolderName });
      setNewFolderName("");
      setShowNewFolder(false);
      fetchData();
    } catch {}
  };

  const deleteDeck = async (id, e) => {
    e.stopPropagation();
    if (!confirm("Delete this deck and all its cards?")) return;
    try {
      await api.delete(`/decks/${id}`);
      fetchData();
      setToast({ message: "Deck deleted", type: "success" });
    } catch {}
  };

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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-100">Decks</h1>
          <p className="text-sm text-stone-500 mt-0.5">{decks.length} decks · {decks.reduce((s, d) => s + (d.total_cards || 0), 0)} cards</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowNewFolder(true)} className="btn-ghost text-xs">
            <FolderPlus size={14} /> Folder
          </button>
          <button onClick={() => setShowNewDeck(true)} className="btn-secondary text-xs">
            <Plus size={14} /> New Deck
          </button>
          <button onClick={() => setShowUpload(true)} className="btn-primary text-xs">
            <Upload size={14} /> Upload PDF
          </button>
        </div>
      </div>

      {/* Upload modal */}
      {showUpload && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => !uploading && setShowUpload(false)}>
          <div className="card w-full max-w-md mx-4 p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display font-bold text-lg">Upload PDF</h3>
              {!uploading && (
                <button onClick={() => setShowUpload(false)} className="text-stone-500 hover:text-stone-300">
                  <X size={18} />
                </button>
              )}
            </div>

            {uploading ? (
              <div className="text-center py-8">
                <ProgressRing value={uploadProgress} max={100} size={80} strokeWidth={6} />
                <p className="text-sm text-stone-400 mt-4">
                  {uploadProgress < 20 ? "Reading PDF..." : uploadProgress < 60 ? "AI generating cards..." : uploadProgress < 90 ? "Almost done..." : "Done!"}
                </p>
              </div>
            ) : (
              <div
                className="border-2 border-dashed border-stone-700 hover:border-accent/40 rounded-2xl p-10 text-center cursor-pointer transition-colors"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleUpload(e.dataTransfer.files[0]); }}
              >
                <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={(e) => handleUpload(e.target.files[0])} />
                <FileText size={36} className="text-stone-600 mx-auto mb-3" />
                <p className="text-sm font-medium text-stone-300 mb-1">Drop your PDF here</p>
                <p className="text-xs text-stone-500">or click to browse · max 10MB</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* New deck modal */}
      {showNewDeck && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowNewDeck(false)}>
          <div className="card w-full max-w-sm mx-4 p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-bold mb-4">New Deck</h3>
            <input value={newDeckName} onChange={(e) => setNewDeckName(e.target.value)} placeholder="Deck name" className="input mb-4" autoFocus onKeyDown={(e) => e.key === "Enter" && createDeck()} />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowNewDeck(false)} className="btn-ghost text-sm">Cancel</button>
              <button onClick={createDeck} className="btn-primary text-sm">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* New folder modal */}
      {showNewFolder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowNewFolder(false)}>
          <div className="card w-full max-w-sm mx-4 p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-bold mb-4">New Folder</h3>
            <input value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} placeholder="Folder name" className="input mb-4" autoFocus onKeyDown={(e) => e.key === "Enter" && createFolder()} />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowNewFolder(false)} className="btn-ghost text-sm">Cancel</button>
              <button onClick={createFolder} className="btn-primary text-sm">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* Folders */}
      {folders.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3">Folders</h2>
          <div className="flex flex-wrap gap-2">
            {folders.map((f) => (
              <div key={f.id} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-900 ring-1 ring-stone-800/60 text-sm text-stone-300 hover:ring-stone-700 cursor-pointer transition-all">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: f.color }} />
                {f.name}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Decks grid */}
      {decks.length === 0 ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">📖</div>
          <p className="text-stone-400 text-lg mb-2">No decks yet</p>
          <p className="text-stone-500 text-sm mb-6">Upload a PDF or create an empty deck to start learning</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => setShowNewDeck(true)} className="btn-secondary text-sm"><Plus size={14} /> Empty Deck</button>
            <button onClick={() => setShowUpload(true)} className="btn-primary text-sm"><Upload size={14} /> Upload PDF</button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.map((deck) => (
            <div key={deck.id} className="card card-hover cursor-pointer group" onClick={() => navigate(`/decks/${deck.id}`)}>
              <div className="flex items-start justify-between mb-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium text-stone-200 truncate">{deck.name}</h3>
                  <p className="text-xs text-stone-500 mt-0.5">{deck.total_cards} cards · {new Date(deck.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <ProgressRing value={deck.mastered || 0} max={deck.total_cards || 1} size={44} strokeWidth={4} />
                  <button onClick={(e) => deleteDeck(deck.id, e)} className="opacity-0 group-hover:opacity-100 text-stone-600 hover:text-red-400 transition-all p-1"><Trash2 size={14} /></button>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-3 flex-wrap">
                {deck.mastered > 0 && <span className="badge badge-green">✓ {deck.mastered}</span>}
                {deck.learning > 0 && <span className="badge badge-amber">~ {deck.learning}</span>}
                {deck.new_cards > 0 && <span className="badge badge-blue">★ {deck.new_cards}</span>}
                {deck.due_today > 0 && <span className="badge badge-red">⚡ {deck.due_today} due</span>}
              </div>

              <div className="h-1.5 bg-stone-800 rounded-full overflow-hidden mb-4">
                <div className="h-full bg-gradient-to-r from-accent-500 to-amber-400 rounded-full transition-all duration-700" style={{ width: `${deck.mastery_pct || 0}%` }} />
              </div>

              <button
                onClick={(e) => { e.stopPropagation(); navigate(`/study/${deck.id}`); }}
                className="btn-primary w-full justify-center text-xs py-2"
              >
                <Play size={13} /> Study Now
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
