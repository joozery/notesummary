"use client";
import { Download } from "lucide-react";
import { businesses, isoDate, sumType } from "@/lib/finance";
import { downloadCsv, money } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useData } from "@/components/layout/data-provider";
import { bucketize } from "@/components/dashboard/bucketize";
import { CashflowChart } from "@/components/dashboard/lazy-cashflow-chart";
import { PageTitle } from "./page-title";

export function ReportsPage() {
  const { transactions } = useData();
  const dates = [...transactions.map((t) => t.date), isoDate()].sort();
  const months = [...new Set(transactions.map((t) => t.date.slice(0, 7)))].sort();
  const report = businesses.map((name) => {
    const rows = transactions.filter((t) => t.business === name);
    return [name, sumType(rows, "INCOME"), sumType(rows, "EXPENSE")] as const;
  });
  return (
    <>
      <PageTitle title="รายงานสรุป" description="สรุปผลแยกตามกิจการและช่วงเวลา" action={
        <Button size="md" onClick={() => downloadCsv("moneyflow-report.csv", [
          ["เดือน", "กิจการ", "รายรับ", "รายจ่าย"],
          ...months.flatMap((m) => businesses.map((b) => { const rows = transactions.filter((t) => t.business === b && t.date.startsWith(m)); return [m, b, sumType(rows, "INCOME"), sumType(rows, "EXPENSE")]; })),
        ])}><Download size={16} />ส่งออก CSV</Button>
      } />
      <div className="grid gap-4 lg:grid-cols-2">
        <CashflowChart series={bucketize(transactions, dates[0], dates[dates.length - 1])} />
        <section className="card sm:p-6">
          <h2 className="section-title mb-2">ผลประกอบการตามกิจการ</h2>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[420px] text-right tabular-nums">
              <thead><tr className="border-b text-[11px] text-muted">{["กิจการ", "รายรับ", "รายจ่าย", "สุทธิ"].map((h, i) => <th key={h} scope="col" className={`py-3 font-normal ${i === 0 ? "text-left" : ""}`}>{h}</th>)}</tr></thead>
              <tbody>{report.map(([name, income, expense]) => <tr key={name} className="border-b last:border-0"><th scope="row" className="py-3 text-left font-normal">{name}</th><td>{money(income)}</td><td>{money(expense)}</td><td>{money(income - expense)}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
