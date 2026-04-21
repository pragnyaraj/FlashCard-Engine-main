import { RotateCcw, ArrowLeft, ThumbsUp, Zap } from "lucide-react";

const RATINGS = [
  { value: 1, label: "Again", shortcut: "1", icon: RotateCcw, color: "bg-red-500/10 text-red-400 ring-red-500/20 hover:bg-red-500/20" },
  { value: 2, label: "Hard", shortcut: "2", icon: ArrowLeft, color: "bg-orange-500/10 text-orange-400 ring-orange-500/20 hover:bg-orange-500/20" },
  { value: 3, label: "Good", shortcut: "3", icon: ThumbsUp, color: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20 hover:bg-emerald-500/20" },
  { value: 4, label: "Easy", shortcut: "4", icon: Zap, color: "bg-blue-500/10 text-blue-400 ring-blue-500/20 hover:bg-blue-500/20" },
];

export default function StudyRating({ onRate, disabled }) {
  return (
    <div className="w-full max-w-2xl mx-auto">
      <p className="text-sm text-stone-500 text-center mb-4 font-medium">
        How well did you know this?
      </p>
      <div className="grid grid-cols-4 gap-3">
        {RATINGS.map(({ value, label, shortcut, icon: Icon, color }) => (
          <button
            key={value}
            onClick={() => onRate(value)}
            disabled={disabled}
            className={`flex flex-col items-center gap-2 py-4 px-3 rounded-xl ring-1 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 ${color}`}
          >
            <Icon size={20} />
            <span className="text-sm font-semibold">{label}</span>
            <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-black/20 text-stone-500 font-mono">{shortcut}</kbd>
          </button>
        ))}
      </div>
    </div>
  );
}
