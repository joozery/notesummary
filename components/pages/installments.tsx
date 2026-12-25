"use client";
import { installmentOf, statusOf } from "@/lib/finance";
import { money } from "@/lib/utils";
import { Progress } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/states";
import { useData } from "@/components/layout/data-provider";
import { AddLoan } from "@/components/dashboard/add-dialogs";
import { LoanBadge } from "@/components/dashboard/tables";
import { PageTitle } from "./page-title";

export function InstallmentsPage() {
  const { loans } = useData();
  return (
    <>
      <PageTitle title="บัญชีรายงวด" description="ความคืบหน้าการผ่อนของแต่ละสัญญา" action={<AddLoan />} />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {loans.map((l) => {
          const percent = Math.round((l.paid / l.principal) * 100);
          return (
            <li key={l.id} className="card">
              <div className="flex items-start justify-between gap-2"><div><h2 className="text-[15px] font-medium">{l.customer}</h2><p className="label">{l.id} · {l.cycle}</p></div><LoanBadge status={statusOf(l)} /></div>
              <p className="mt-5 text-[32px] tracking-[-0.03em] tabular-nums">{money(installmentOf(l))}<span className="label ml-1">/ งวด</span></p>
              <Progress value={percent} label={`ชำระแล้ว ${percent}%`} className="my-2" />
              <p className="label">ชำระแล้ว {money(l.paid)} จาก {money(l.principal)} ({l.installments} งวด)</p>
            </li>
          );
        })}
      </ul>
      {!loans.length && <div className="card"><EmptyState title="ยังไม่มีสัญญา" hint="เพิ่มสัญญาเงินกู้เพื่อเริ่มติดตาม" /></div>}
    </>
  );
}
