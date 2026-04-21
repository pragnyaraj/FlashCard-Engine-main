import { useEffect } from "react";
import { X, CheckCircle, AlertCircle } from "lucide-react";

export default function Toast({ message, type = "success", onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed top-5 right-5 z-[999] toast-enter">
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl shadow-black/30 ring-1 max-w-sm ${
          type === "error"
            ? "bg-red-950/90 ring-red-500/30 text-red-200"
            : "bg-emerald-950/90 ring-emerald-500/30 text-emerald-200"
        }`}
      >
        {type === "error" ? (
          <AlertCircle size={18} className="text-red-400 shrink-0" />
        ) : (
          <CheckCircle size={18} className="text-emerald-400 shrink-0" />
        )}
        <span className="text-sm font-medium">{message}</span>
        <button onClick={onClose} className="ml-auto text-stone-500 hover:text-stone-300">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
