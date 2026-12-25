"use client";
import { sumType } from "@/lib/finance";
import { money } from "@/lib/utils";
import { useData } from "@/components/layout/data-provider";
import { AddTransaction } from "@/components/dashboard/add-dialogs";
import { TransactionTable } from "@/components/dashboard/tables";
import { PageTitle, Stats } from "./page-title";

export function TransactionsPage({ initialQuery }: { initialQuery?: string }) {
  const { transactions } = useData();
  return (
    <>
      <PageTitle title="รายรับ / รายจ่าย" description="บันทึกและติดตามธุรกรรมทั้งหมด" action={<AddTransaction />} />
      <Stats items={[["รายรับรวม", money(sumType(transactions, "INCOME"))], ["รายจ่ายรวม", money(sumType(transactions, "EXPENSE"))], ["โอนเงินรวม", money(sumType(transactions, "TRANSFER"))]]} />
      <TransactionTable key={initialQuery} title="รายการธุรกรรม" rows={transactions} initialQuery={initialQuery} />
    </>
  );
}
