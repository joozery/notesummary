"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from "recharts";
import { type TxType } from "@/lib/finance";
import { type Bucket } from "./bucketize";
import { cn, compactMoney, money, shortDate } from "@/lib/utils";
import { EmptyState } from "@/components/ui/states";


const axisLabel = (label: string) =>
  label.length === 7
    ? new Intl.DateTimeFormat("th-TH", { month: "short", year: "2-digit" }).format(new Date(`${label}-15T12:00:00`))
    : new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short" }).format(new Date(`${label}T12:00:00`));

type ShapeProps = { x?: number; y?: number; width?: number; height?: number; index?: number };

function HatchedBar({ x = 0, y = 0, width = 0, height = 0, selected }: ShapeProps & { selected: boolean }) {
  if (height <= 0 || width <= 0) return null;
  return (
    <g className="cursor-pointer">
      <rect x={x} y={y} width={width} height={height} rx={2} fill={selected ? "var(--primary)" : "url(#hatch)"} stroke="var(--foreground)" />
      <rect x={x} y={y} width={width} height={Math.min(5, height)} fill="var(--foreground)" />
    </g>
  );
}

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const b = payload[0].payload as Bucket;
  return (
    <div className="rounded-2xl bg-foreground px-3.5 py-2.5 text-white">
      <p className="text-[11px] text-white/70">{axisLabel(b.label)}</p>
      <p className="tabular-nums">รายรับ {money(b.income)}</p>
      <p className="tabular-nums">รายจ่าย {money(b.expense)}</p>
    </div>
  );
}

export function CashflowChart({ series }: { series: Bucket[] }) {
  const [metric, setMetric] = useState<"income" | "expense">("income");
  const [picked, setPicked] = useState<string | null>(null);
  const found = series.findIndex((b) => b.label === picked);
  const selected = found >= 0 ? found : series.length - 1;
  const current = series[selected];
  const type: TxType = metric === "income" ? "INCOME" : "EXPENSE";
  const name = type === "INCOME" ? "รายรับ" : "รายจ่าย";
  const total = series.reduce((sum, b) => sum + b[metric], 0);

  return (
    <section className="card sm:p-6" aria-labelledby="chart-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="chart-title" className="section-title">{name}ตามช่วงเวลา</h2>
          <p className="label mt-1">เลือกแท่งกราฟ หรือใช้แถบเลื่อนด้านล่าง</p>
        </div>
        <div role="group" aria-label="ข้อมูลในกราฟ" className="flex gap-1 rounded-full bg-secondary p-1">
          {([["income", "รายรับ"], ["expense", "รายจ่าย"]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={metric === id} onClick={() => setMetric(id)} className={cn("h-8 rounded-full px-3 text-xs", metric === id && "bg-foreground text-white")}>{label}</button>
          ))}
        </div>
      </div>
      {current && total > 0 ? (
        <>
          <div aria-live="polite" className="my-5">
            <p className="text-[36px] leading-none tracking-[-0.03em] tabular-nums">{money(current[metric])}</p>
            <p className="label mt-2">{axisLabel(current.label)} · รวมทั้งช่วง {money(total)}</p>
          </div>
          <div className="h-64 sm:h-72" role="img" aria-label={`กราฟแท่ง${name} รวม ${money(total)}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="5" height="5" fill="var(--surface)" /><line x1="0" y1="0" x2="0" y2="5" stroke="var(--foreground)" strokeWidth="1.2" />
                  </pattern>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis dataKey="label" tickFormatter={axisLabel} axisLine={false} tickLine={false} minTickGap={24} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                <YAxis width={48} axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} tickFormatter={compactMoney} />
                <Tooltip cursor={{ fill: "var(--secondary)" }} content={<ChartTooltip />} />
                <Bar dataKey={metric} maxBarSize={22} isAnimationActive={false} onClick={(_, i) => setPicked(series[i].label)}
                  shape={(props: unknown) => <HatchedBar {...(props as ShapeProps)} selected={(props as ShapeProps).index === selected} />} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {series.length > 1 && (
            <label className="mt-3 flex items-center justify-end gap-2 text-[11px] text-muted">
              เลือกช่วง
              <input type="range" min={0} max={series.length - 1} value={selected} onChange={(e) => setPicked(series[Number(e.target.value)].label)} aria-valuetext={axisLabel(current.label)} className="w-40 accent-black" />
            </label>
          )}
        </>
      ) : (
        <EmptyState title={`ยังไม่มี${name}ในช่วงนี้`} hint="ลองเลือกช่วงวันที่หรือกิจการอื่น" />
      )}
    </section>
  );
}
