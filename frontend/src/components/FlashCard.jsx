import { useState } from "react";

export default function FlashCard({ card, flipped, onFlip }) {
  const diffLabel = card.difficulty <= 0.2 ? "Easy" : card.difficulty <= 0.45 ? "Medium" : "Hard";
  const diffColor = card.difficulty <= 0.2 ? "text-emerald-400" : card.difficulty <= 0.45 ? "text-amber-400" : "text-red-400";

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Card meta */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <span className="badge badge-blue">{card.topic}</span>
        <span className={`badge ${card.difficulty <= 0.2 ? 'badge-green' : card.difficulty <= 0.45 ? 'badge-amber' : 'badge-red'}`}>
          {diffLabel}
        </span>
        <span className="badge badge-stone">{card.card_type}</span>
      </div>

      {/* 3D Card */}
      <div
        className="perspective cursor-pointer select-none"
        style={{ minHeight: "280px" }}
        onClick={onFlip}
      >
        <div
          className={`relative w-full preserve-3d transition-transform duration-500 ease-out`}
          style={{
            minHeight: "280px",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          {/* Front */}
          <div className="absolute inset-0 backface-hidden rounded-2xl bg-surface-900 ring-1 ring-stone-800/60 p-8 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-semibold tracking-[3px] text-stone-500 uppercase mb-6">
              Question
            </span>
            <p className="text-lg leading-relaxed text-stone-100 font-medium max-w-md">
              {card.front}
            </p>
            <span className="absolute bottom-5 text-xs text-stone-600">
              tap to reveal
            </span>
          </div>

          {/* Back */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-surface-850 ring-1 ring-accent/10 p-8 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-semibold tracking-[3px] text-accent-500 uppercase mb-6">
              Answer
            </span>
            <p className="text-base leading-relaxed text-stone-200 max-w-md">
              {card.back}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
