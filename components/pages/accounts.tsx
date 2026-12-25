"use client";
import { accounts, sumType } from "@/lib/finance";
import { money } from "@/lib/utils";
import { useData } from "@/components/layout/data-provider";
import { AddTransaction } from "@/components/dashboard/add-dialogs";
import { TransactionTable } from "@/components/dashboard/tables";
import { PageTitle, Stats } from "./page-title";

export function AccountsPage() {
  const { transactions } = useData();
  const names = [...new Set<string>([...accounts, ...transactions.map((t) => t.account)])];
  return (
    <>
      <PageTitle title="บัญชีเงินสด / ธนาคาร" description="ยอดสุทธิคำนวณจากรายการที่บันทึก ไม่รวมยอดยกมาและรายการโอน" action={<AddTransaction />} />
      <Stats items={names.map((name) => { const rows = transactions.filter((t) => t.account === name); return [name, money(sumType(rows, "INCOME") - sumType(rows, "EXPENSE"))]; })} />
      <TransactionTable title="ความเคลื่อนไหวของบัญชี" rows={transactions} />
    </>
  );
}
