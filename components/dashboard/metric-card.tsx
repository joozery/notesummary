import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sparkline } from "./sparkline";

export function MetricCard({ label, value, change, note, series, lowerIsBetter }: {
  label: string; value: string; change?: number | null; note: string; series?: number[]; lowerIsBetter?: boolean;
}) {
  const known = typeof change === "number";
  const up = known && change >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <article className="card flex flex-col max-md:rounded-2xl max-md:p-3.5">
      <h2 className="label">{label}</h2>
      <p className="mt-2 text-[24px] md:mt-3 md:text-[30px] leading-none tracking-[-0.03em] tabular-nums 2xl:text-[38px]">{value}</p>
      <div className="my-3 h-10">{series && <Sparkline values={series} />}</div>
      <div className="mt-auto flex flex-wrap items-center gap-2">
        {known && (
          // Yellow is a favorable move, black unfavorable; arrow and hidden text say the same.
          <span className={cn("flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] tabular-nums", up !== !!lowerIsBetter ? "bg-primary" : "bg-foreground text-white")}>
            <Icon size={12} />{Math.abs(change).toFixed(1)}%<span className="sr-only">{up ? " เพิ่มขึ้น" : " ลดลง"}</span>
          </span>
        )}
        <span className="label">{note}</span>
      </div>
    </article>
  );
}
