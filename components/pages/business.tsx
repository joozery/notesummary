"use client";
import { sumType } from "@/lib/finance";
import { money } from "@/lib/utils";
import { useData } from "@/components/layout/data-provider";
import { AddTransaction } from "@/components/dashboard/add-dialogs";
import { TransactionTable } from "@/components/dashboard/tables";
import { PageTitle, Stats } from "./page-title";

export function BusinessPage({ business, title }: { business: string; title: string }) {
  const { transactions } = useData();
  const rows = transactions.filter((t) => t.business === business);
  const income = sumType(rows, "INCOME");
  const expense = sumType(rows, "EXPENSE");
  return (
    <>
      <PageTitle title={title} description={`รายรับและรายจ่ายของ${business}`} action={<AddTransaction business={business} />} />
      <Stats items={[["รายรับ", money(income)], ["รายจ่าย", money(expense)], ["กำไรสุทธิ", money(income - expense)]]} />
      <TransactionTable title={`รายการของ${business}`} rows={rows} />
    </>
  );
}
