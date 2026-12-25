"use client";
import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { installmentOf, isoDate, statusOf, sumType } from "@/lib/finance";
import { money } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/button";
import { Progress } from "@/components/ui/controls";
import { useData } from "@/components/layout/data-provider";

export function FinancialSummary() {
  const { loans, transactions, schedules } = useData();
  const month = isoDate().slice(0, 7);
  const thisMonth = transactions.filter((t) => t.date.startsWith(month));
  const income = sumType(thisMonth, "INCOME");
  const expense = sumType(thisMonth, "EXPENSE");
  const net = sumType(transactions, "INCOME") - sumType(transactions, "EXPENSE");
  const due = loans.filter((l) => statusOf(l) !== "PAID" && l.dueDate.slice(0, 7) <= month).reduce((s, l) => s + installmentOf(l), 0)
    + schedules.filter((s) => s.dueDate.slice(0, 7) <= month).reduce((s, x) => s + x.amount, 0);
  const overdue = loans.filter((l) => statusOf(l) === "OVERDUE");
  const used = income ? Math.min(100, Math.round((expense / income) * 100)) : expense ? 100 : 0;

  return (
    <section className="flex min-w-0 flex-col rounded-card bg-primary p-5 md:p-6" aria-labelledby="summary-title">
      <h2 id="summary-title" className="section-title">ยอดเงินสุทธิ</h2>
      <p className="mt-4 text-[38px] md:text-[44px] leading-none tracking-[-0.04em] tabular-nums">{money(net)}</p>
      <p className="mt-2 text-xs">จากรายการที่บันทึกทั้งหมด (รายรับ − รายจ่าย)</p>

      <dl className="mt-6 divide-y divide-foreground/30 border-y border-foreground/30">
        <div className="flex justify-between gap-2 py-3"><dt>รอเก็บถึงสิ้นเดือน</dt><dd className="tabular-nums">{money(due)}</dd></div>
        <div className="flex justify-between gap-2 py-3"><dt>คาดการณ์ถ้าเก็บได้ครบ</dt><dd className="tabular-nums">{money(net + due)}</dd></div>
      </dl>

      <div className="mt-6">
        <div className="mb-2 flex items-baseline justify-between gap-2"><span>รายจ่ายเดือนนี้</span><span className="text-lg tabular-nums">{money(expense)}</span></div>
        <Progress value={used} label="รายจ่ายเทียบกับรายรับเดือนนี้" className="bg-foreground/15" />
        <p className="mt-2 text-[11px]">เทียบกับรายรับเดือนนี้ {money(income)}</p>
      </div>

      <div className="mt-6 flex gap-3 rounded-2xl border border-foreground p-3.5">
        <CircleAlert size={18} strokeWidth={1.6} className="shrink-0" />
        <p className="text-xs leading-relaxed">{overdue.length ? `มี ${overdue.length} สัญญาเกินกำหนดชำระ ยอดงวดรวม ${money(overdue.reduce((s, l) => s + installmentOf(l), 0))}` : "ไม่มีสัญญาเกินกำหนดชำระ"}</p>
      </div>

      <div className="mt-auto grid grid-cols-2 gap-2 pt-6">
        <Link href="/collections" className={buttonStyles({ size: "md" })}>เก็บเงิน</Link>
        <Link href="/reports" className={buttonStyles({ size: "md", variant: "secondary" })}>ดูรายงาน</Link>
      </div>
    </section>
  );
}
