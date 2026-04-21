import { useState, useEffect, useRef } from "react";
import { Send, Bot, User, Sparkles, Library } from "lucide-react";
import api from "../api/client";

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [decks, setDecks] = useState([]);
  const [selectedDeck, setSelectedDeck] = useState(null);
  const bottomRef = useRef();

  useEffect(() => {
    api.get("/decks").then(setDecks).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || sending) return;

    const userMsg = { role: "user", content: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const res = await api.post("/chat/", {
        message: input,
        conversation_history: history,
        deck_id: selectedDeck?.id || null,
      });

      setMessages((prev) => [...prev, { role: "assistant", content: res.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, something went wrong. Please try again." },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-100 flex items-center gap-2">
            <Sparkles size={22} className="text-accent-400" />
            AI Study Assistant
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">Ask questions about your flashcards and topics</p>
        </div>

        {/* Deck selector */}
        <div className="flex items-center gap-2">
          <Library size={14} className="text-stone-500" />
          <select
            value={selectedDeck?.id || ""}
            onChange={(e) => {
              const d = decks.find((dk) => dk.id === e.target.value);
              setSelectedDeck(d || null);
            }}
            className="input py-2 text-xs w-48"
          >
            <option value="">No deck context</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4 pr-1">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-accent-500/10 flex items-center justify-center mb-4">
              <Bot size={28} className="text-accent-400" />
            </div>
            <h3 className="font-display font-bold text-lg text-stone-200 mb-2">How can I help?</h3>
            <p className="text-sm text-stone-500 max-w-sm mb-6">
              I can explain concepts, simplify topics, provide examples, or quiz you on your flashcards.
            </p>
            <div className="flex flex-wrap gap-2 justify-center max-w-lg">
              {[
                "Explain this concept simply",
                "Give me a practice problem",
                "What are common mistakes?",
                "How does this connect to...",
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => setInput(q)}
                  className="px-3 py-2 rounded-xl bg-surface-900 ring-1 ring-stone-800/60 text-xs text-stone-400 hover:text-stone-200 hover:ring-stone-700 transition-all"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
            {msg.role === "assistant" && (
              <div className="w-7 h-7 rounded-lg bg-accent-500/10 flex items-center justify-center shrink-0 mt-0.5">
                <Bot size={14} className="text-accent-400" />
              </div>
            )}
            <div
              className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-accent-500/15 text-stone-200 ring-1 ring-accent-500/20 rounded-br-md"
                  : "bg-surface-900 text-stone-300 ring-1 ring-stone-800/60 rounded-bl-md"
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.content}</div>
            </div>
            {msg.role === "user" && (
              <div className="w-7 h-7 rounded-lg bg-stone-800 flex items-center justify-center shrink-0 mt-0.5">
                <User size={14} className="text-stone-400" />
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-lg bg-accent-500/10 flex items-center justify-center shrink-0">
              <Bot size={14} className="text-accent-400" />
            </div>
            <div className="bg-surface-900 ring-1 ring-stone-800/60 rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-stone-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-1.5 h-1.5 rounded-full bg-stone-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-1.5 h-1.5 rounded-full bg-stone-500 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 pt-3 border-t border-stone-800/50">
        {selectedDeck && (
          <div className="text-[11px] text-stone-500 mb-2 flex items-center gap-1.5">
            <Library size={11} />
            Context: <span className="text-stone-400">{selectedDeck.name}</span>
          </div>
        )}
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask anything about your study material..."
            className="input resize-none min-h-[44px] max-h-32 py-3"
            rows={1}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || sending}
            className="btn-primary px-4 shrink-0 disabled:opacity-40"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
