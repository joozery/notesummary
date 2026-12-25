"use client";
import { outstandingOf, statusOf } from "@/lib/finance";
import { money } from "@/lib/utils";
import { useData } from "@/components/layout/data-provider";
import { AddLoan } from "@/components/dashboard/add-dialogs";
import { LoanTable } from "@/components/dashboard/tables";
import { PageTitle, Stats } from "./page-title";

export function LoansPage({ initialQuery }: { initialQuery?: string }) {
  const { loans } = useData();
  return (
    <>
      <PageTitle title="จัดการเงินกู้" description="ลูกหนี้ สัญญา และวันครบกำหนดชำระ" action={<AddLoan />} />
      <Stats items={[["เงินต้นคงค้าง", money(loans.reduce((s, l) => s + outstandingOf(l), 0))], ["ใกล้ครบกำหนด", `${loans.filter((l) => statusOf(l) === "DUE_SOON").length} สัญญา`], ["เกินกำหนด", `${loans.filter((l) => statusOf(l) === "OVERDUE").length} สัญญา`]]} />
      <LoanTable key={initialQuery} title="สัญญาเงินกู้ทั้งหมด" rows={loans} initialQuery={initialQuery} />
    </>
  );
}
