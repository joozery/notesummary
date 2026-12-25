"use client";
import { useState } from "react";
import { HandCoins, Trash2 } from "lucide-react";
import { installmentOf, isoDate, outstandingOf, statusOf } from "@/lib/finance";
import { money, shortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/overlays";
import { EmptyState } from "@/components/ui/states";
import { useData } from "@/components/layout/data-provider";
import { RecordDialog } from "@/components/dashboard/record-dialog";
import { LoanBadge } from "@/components/dashboard/tables";
import { PageTitle, Stats } from "./page-title";

export function CollectionsPage() {
  const { loans, schedules, add, remove, recordPayment, receiveSchedule } = useData();
  // Confirm before recording: it creates an income entry.
  const [paying, setPaying] = useState<{ id: string; name: string; amount: number; schedule: boolean } | null>(null);
  const due = [
    ...loans.filter((l) => outstandingOf(l) > 0).map((l) => ({ id: l.id, name: l.customer, amount: installmentOf(l), date: l.dueDate, status: statusOf(l), schedule: false })),
    ...schedules.map((s) => ({ id: s.id, name: s.customer, amount: s.amount, date: s.dueDate, status: s.dueDate < isoDate() ? ("OVERDUE" as const) : ("ACTIVE" as const), schedule: true })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const sum = (list: typeof due) => money(list.reduce((s, x) => s + x.amount, 0));

  return (
    <>
      <PageTitle title="แจ้งเตือนและเก็บเงิน" description="ใครต้องจ่ายเท่าไร และครบกำหนดวันไหน" action={
        <RecordDialog trigger="เพิ่มกำหนดการ" title="เพิ่มกำหนดการเก็บเงิน" description="รายการติดตามแบบกำหนดเอง"
          inputs={[{ name: "customer", label: "ชื่อลูกค้า/รายการ" }, { name: "amount", label: "จำนวนเงิน (บาท)", type: "number", min: 1 }, { name: "dueDate", label: "วันครบกำหนด", type: "date" }]}
          onSubmit={(v) => add("schedules", { customer: v.customer, amount: Number(v.amount), dueDate: v.dueDate })} />
      } />
      <Stats items={[["ครบกำหนดวันนี้", sum(due.filter((d) => d.date === isoDate()))], ["เกินกำหนด", sum(due.filter((d) => d.status === "OVERDUE"))], ["รอเก็บทุกรายการ", sum(due)]]} />
      <section className="card">
        <h2 className="section-title mb-2">รายการที่ต้องติดตาม</h2>
        <ul className="divide-y">
          {due.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 py-3.5">
              <div className="min-w-40 flex-1"><p className="font-medium">{d.name}</p><p className="label">{d.schedule ? "กำหนดการเพิ่มเติม" : d.id} · ครบกำหนด {shortDate(d.date)}</p></div>
              <LoanBadge status={d.status} />
              <span className="w-24 text-right tabular-nums">{money(d.amount)}</span>
              <Button onClick={() => setPaying(d)}><HandCoins size={14} />บันทึกรับเงิน</Button>
              {d.schedule && <Button variant="ghost" size="icon" aria-label={`ลบกำหนดการ ${d.name}`} onClick={() => remove("schedules", [d.id])}><Trash2 size={15} /></Button>}
            </li>
          ))}
        </ul>
        {!due.length && <EmptyState title="เก็บครบแล้ว" hint="ไม่มีรายการรอเก็บเงิน" />}
      </section>
      <ConfirmDialog open={!!paying} onOpenChange={(open) => !open && setPaying(null)} title="ยืนยันการรับเงิน" confirmLabel="บันทึกรับเงิน"
        description={paying ? `รับ ${money(paying.amount)} จาก ${paying.name} และบันทึกเป็นรายรับวันนี้` : ""}
        onConfirm={() => { if (paying) (paying.schedule ? receiveSchedule : recordPayment)(paying.id); setPaying(null); }} />
    </>
  );
}
