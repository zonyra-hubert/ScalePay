"use client";

import React from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonth, shiftMonth } from "@/utils/formatters";

interface MonthSwitcherProps {
  month: string; // YYYY-MM
  onChange: (month: string) => void;
}

export function MonthSwitcher({ month, onChange }: MonthSwitcherProps) {
  const buttonClass =
    "size-7 grid place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <div className="flex items-center h-9 bg-card border border-border rounded-lg p-0.5 shadow-xs">
      <button
        type="button"
        onClick={() => onChange(shiftMonth(month, -1))}
        className={buttonClass}
        aria-label="Previous month"
      >
        <ChevronLeft size={15} />
      </button>
      <span
        className="text-xs font-semibold px-2.5 min-w-[120px] text-center select-none flex items-center gap-1.5 justify-center text-foreground tabular-nums"
        aria-live="polite"
      >
        <Calendar size={12} className="text-muted-foreground" />
        {formatMonth(month)}
      </span>
      <button
        type="button"
        onClick={() => onChange(shiftMonth(month, 1))}
        className={buttonClass}
        aria-label="Next month"
      >
        <ChevronRight size={15} />
      </button>
    </div>
  );
}
