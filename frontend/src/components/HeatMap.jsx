import { useMemo } from "react";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAYS = ["", "Mon", "", "Wed", "", "Fri", ""];

const LEVEL_COLORS = [
  "bg-stone-800/50",    // 0 - no activity
  "bg-emerald-900/60",  // 1
  "bg-emerald-800/70",  // 2
  "bg-emerald-600/80",  // 3
  "bg-emerald-400",     // 4
];

const CELL = 11;
const GAP = 3;
const COL_W = CELL + GAP;
const DAY_LABEL_W = 28;

export default function HeatMap({ data = [] }) {
  const weeks = useMemo(() => {
    if (!data.length) return [];
    const result = [];
    let week = [];
    const firstDate = new Date(data[0]?.date || Date.now());
    const startDay = firstDate.getDay();

    for (let i = 0; i < startDay; i++) {
      week.push(null);
    }

    for (const day of data) {
      week.push(day);
      if (week.length === 7) {
        result.push(week);
        week = [];
      }
    }
    if (week.length > 0) {
      while (week.length < 7) week.push(null);
      result.push(week);
    }
    return result;
  }, [data]);

  const monthLabels = useMemo(() => {
    const labels = [];
    let lastMonth = -1;
    weeks.forEach((week, wi) => {
      for (const day of week) {
        if (day) {
          const d = new Date(day.date);
          const m = d.getMonth();
          if (m !== lastMonth) {
            labels.push({ month: MONTHS[m], weekIndex: wi });
            lastMonth = m;
          }
          break;
        }
      }
    });
    return labels;
  }, [weeks]);

  const totalReviews = data.reduce((sum, d) => sum + (d?.count || 0), 0);
  const activeDays = data.filter(d => d?.count > 0).length;

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-stone-200">Study Activity</h3>
          <p className="text-xs text-stone-500 mt-0.5">
            {totalReviews} reviews · {activeDays} active days
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-stone-500">
          <span>Less</span>
          {LEVEL_COLORS.map((c, i) => (
            <div key={i} className={`w-2.5 h-2.5 rounded-sm ${c}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        {/* Month labels row */}
        <div className="relative" style={{ height: 16, marginLeft: DAY_LABEL_W }}>
          {monthLabels.map(({ month, weekIndex }, i) => (
            <span
              key={i}
              className="absolute text-[10px] text-stone-500 select-none"
              style={{ left: weekIndex * COL_W }}
            >
              {month}
            </span>
          ))}
        </div>

        {/* Grid area: day labels + cells */}
        <div className="flex gap-0">
          {/* Day labels column */}
          <div className="flex flex-col gap-[3px] shrink-0" style={{ width: DAY_LABEL_W }}>
            {DAYS.map((d, i) => (
              <div
                key={i}
                className="text-[9px] text-stone-600 text-right pr-1.5"
                style={{ height: CELL, lineHeight: `${CELL}px` }}
              >
                {d}
              </div>
            ))}
          </div>

          {/* Weeks columns */}
          <div className="flex gap-[3px]">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((day, di) => (
                  <div
                    key={di}
                    className={`rounded-sm transition-colors ${
                      day ? LEVEL_COLORS[day.level || 0] : "bg-transparent"
                    }`}
                    style={{ width: CELL, height: CELL }}
                    title={day ? `${day.date}: ${day.count} reviews` : ""}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
