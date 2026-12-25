"use client";
import { installmentOf, isoDate, outstandingOf } from "@/lib/finance";
import { money, shortDate } from "@/lib/utils";
import { EmptyState } from "@/components/ui/states";
import { useData } from "@/components/layout/data-provider";
import { PageTitle } from "./page-title";

export function CalendarPage() {
  const { loans, schedules } = useData();
  const events = [
    ...loans.filter((l) => outstandingOf(l) > 0).map((l) => ({ id: l.id, date: l.dueDate, name: l.customer, amount: installmentOf(l) })),
    ...schedules.map((s) => ({ id: s.id, date: s.dueDate, name: s.customer, amount: s.amount })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const days = [...new Set(events.map((e) => e.date))];
  return (
    <>
      <PageTitle title="ปฏิทินการเงิน" description="วันครบกำหนดที่กำลังรออยู่ เรียงตามวันที่" />
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {days.map((day) => (
          <li key={day} className={day === isoDate() ? "rounded-card bg-primary p-5" : "card"}>
            <h2 className="section-title">{shortDate(day)}{day < isoDate() && <span className="label ml-2">เกินกำหนด</span>}</h2>
            <ul className="mt-3 divide-y">{events.filter((e) => e.date === day).map((e) => <li key={e.id} className="flex justify-between gap-3 py-2"><span>{e.name}</span><span className="tabular-nums">{money(e.amount)}</span></li>)}</ul>
          </li>
        ))}
      </ol>
      {!days.length && <div className="card"><EmptyState title="ไม่มีกำหนดการ" hint="ไม่มีรายการรอครบกำหนด" /></div>}
    </>
  );
}
