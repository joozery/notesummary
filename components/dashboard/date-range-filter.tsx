"use client";
import { motion } from "framer-motion";
import { addDays, isoDate } from "@/lib/finance";
import { cn } from "@/lib/utils";

export const ranges = [
  { id: "today", label: "วันนี้" }, { id: "7d", label: "7 วัน" }, { id: "30d", label: "30 วัน" }, { id: "mtd", label: "เดือนนี้" }, { id: "all", label: "ทั้งหมด" },
] as const;
export type RangeId = (typeof ranges)[number]["id"];

/** Current period and the equally long period before it. "all" has no comparison. */
export function periods(range: RangeId, dates: string[]) {
  const end = isoDate();
  if (range === "all") {
    const sorted = [...dates, end].sort();
    return { start: sorted[0], end: sorted[sorted.length - 1], previous: null };
  }
  const days = range === "today" ? 1 : range === "7d" ? 7 : range === "30d" ? 30 : Number(end.slice(8));
  const start = addDays(end, 1 - days);
  return { start, end, previous: { start: addDays(start, -days), end: addDays(start, -1) } };
}

export function DateRangeFilter({ value, onChange }: { value: RangeId; onChange: (range: RangeId) => void }) {
  return (
    <div role="group" aria-label="ช่วงวันที่" className="flex max-w-full gap-1 overflow-x-auto max-md:w-full max-md:[&>button]:flex-1 max-md:[&>button]:whitespace-nowrap max-md:[&>button]:px-1 rounded-full border bg-surface p-1">
      {ranges.map((range) => (
        <button key={range.id} type="button" aria-pressed={value === range.id} onClick={() => onChange(range.id)}
          className={cn("relative isolate h-9 shrink-0 rounded-full px-3.5 text-xs transition-colors duration-150", value === range.id ? "text-white" : "hover:bg-secondary")}>
          {value === range.id && <motion.span layoutId="range-active" aria-hidden className="absolute inset-0 -z-10 rounded-full bg-foreground" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          {range.label}
        </button>
      ))}
    </div>
  );
}
