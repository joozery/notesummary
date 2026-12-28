"use client";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CircleAlert, CircleCheck, Clock, HandCoins } from "lucide-react";
import { loanStatusText, outstandingOf, statusOf, txTypeText, type Loan, type LoanStatus, type Transaction } from "@/lib/finance";
import { cn, money, shortDate } from "@/lib/utils";
import { useData } from "@/components/layout/data-provider";
import { DataTable } from "./data-table";

const badge = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px]";

export function LoanBadge({ status }: { status: LoanStatus }) {
  const Icon = status === "OVERDUE" ? CircleAlert : status === "PAID" ? CircleCheck : Clock;
  const style = { OVERDUE: "bg-foreground text-white", DUE_SOON: "bg-primary", ACTIVE: "bg-secondary", PAID: "border" }[status];
  return <span className={cn(badge, style)}><Icon size={12} />{loanStatusText[status]}</span>;
}

export function TransactionTable({ title, rows, initialQuery }: { title: string; rows: Transaction[]; initialQuery?: string }) {
  const { remove } = useData();
  const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <DataTable title={title} rows={sorted} filename="moneyflow-transactions.csv" initialQuery={initialQuery} onDelete={(ids) => remove("transactions", ids)}
      mobile={(t) => (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0"><p className="truncate font-medium">{t.business === "หวย" && t.customerName ? `${t.customerName} · ${t.note}` : t.note}</p><p className="label truncate">{t.business} · {shortDate(t.date)}{t.time ? ` ${t.time}` : ""}{t.recordedBy ? ` · ลงโดย ${t.recordedBy}` : ""}</p></div>
          <div className="shrink-0 text-right"><p className="tabular-nums">{t.type === "INCOME" ? "+" : t.type === "EXPENSE" ? "−" : ""}{money(t.amount)}</p><p className="label">{txTypeText[t.type]}</p></div>
        </div>
      )}
      filter={{ label: "กรองประเภท", all: "ทุกประเภท", options: Object.values(txTypeText), value: (t) => txTypeText[t.type] }}
      fields={[
        { key: "date", header: "วันที่", value: (t) => t.date, cell: (t) => shortDate(t.date) },
        { key: "time", header: "เวลา", value: (t) => t.time ?? "" },
        { key: "recordedBy", header: "ผู้บันทึก", value: (t) => t.recordedBy ?? "ไม่ระบุ" },
        { key: "note", header: "รายละเอียด", value: (t) => t.note },
        { key: "business", header: "กิจการ", value: (t) => t.business },
        { key: "category", header: "หมวดหมู่ / ชื่อลูกค้า", value: (t) => t.business === "หวย" ? t.customerName ?? "" : t.category },
        { key: "account", header: "บัญชี", value: (t) => t.account },
        { key: "amount", header: "จำนวนเงิน", value: (t) => t.amount, cell: (t) => <span className="tabular-nums">{t.type === "INCOME" ? "+" : t.type === "EXPENSE" ? "−" : ""}{money(t.amount)}</span> },
        { key: "type", header: "ประเภท", value: (t) => txTypeText[t.type], cell: (t) => { const Icon = t.type === "INCOME" ? ArrowDownLeft : t.type === "EXPENSE" ? ArrowUpRight : ArrowLeftRight; return <span className={cn(badge, t.type === "INCOME" ? "bg-primary" : "bg-secondary")}><Icon size={12} />{txTypeText[t.type]}</span>; } },
      ]}
    />
  );
}

export function LoanTable({ title, rows, initialQuery }: { title: string; rows: Loan[]; initialQuery?: string }) {
  const { remove, recordPayment } = useData();
  return (
    <DataTable title={title} rows={rows} filename="moneyflow-loans.csv" initialQuery={initialQuery} onDelete={(ids) => remove("loans", ids)}
      mobile={(l) => (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0"><p className="truncate font-medium">{l.customer}</p><p className="label truncate">{l.id} · {shortDate(l.dueDate)}</p></div>
          <div className="flex shrink-0 flex-col items-end gap-1"><p className="tabular-nums">{money(outstandingOf(l))}</p><LoanBadge status={statusOf(l)} /></div>
        </div>
      )}
      filter={{ label: "กรองสถานะ", all: "ทุกสถานะ", options: Object.values(loanStatusText), value: (l) => loanStatusText[statusOf(l)] }}
      actions={[{ label: "บันทึกรับเงิน 1 งวด", icon: <HandCoins size={15} />, onSelect: (l) => recordPayment(l.id), disabled: (l) => outstandingOf(l) === 0 }]}
      fields={[
        { key: "id", header: "รหัสสัญญา", value: (l) => l.id },
        { key: "customer", header: "ลูกหนี้", value: (l) => l.customer },
        { key: "phone", header: "โทรศัพท์", value: (l) => l.phone },
        { key: "principal", header: "เงินต้น", value: (l) => l.principal, cell: (l) => money(l.principal) },
        { key: "paid", header: "ชำระแล้ว", value: (l) => l.paid, cell: (l) => money(l.paid) },
        { key: "outstanding", header: "คงเหลือ", value: outstandingOf, cell: (l) => money(outstandingOf(l)) },
        { key: "cycle", header: "รอบชำระ", value: (l) => l.cycle },
        { key: "dueDate", header: "ครบกำหนด", value: (l) => l.dueDate, cell: (l) => shortDate(l.dueDate) },
        { key: "status", header: "สถานะ", value: (l) => loanStatusText[statusOf(l)], cell: (l) => <LoanBadge status={statusOf(l)} /> },
      ]}
    />
  );
}
