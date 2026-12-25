import React from "react";

interface BarItem {
  label: string;
  value: number;
  sublabel?: string;
  color?: string;
}

export function HorizontalBarChart({
  items,
  maxValue,
  unit = "",
}: {
  items: BarItem[];
  maxValue?: number;
  unit?: string;
}) {
  const max = maxValue ?? Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const pct = Math.max(2, Math.min(100, (item.value / max) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-200">{item.label}</span>
              <span className="text-zinc-400">
                {item.value}
                {unit}
                {item.sublabel ? ` (${item.sublabel})` : ""}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pct}%`,
                  backgroundColor: item.color || "#f59e0b",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
