"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import * as Accordion from "@radix-ui/react-accordion";
import { Plus, TriangleAlert } from "lucide-react";
import { businesses, installmentOf, outstandingOf, statusOf, sumType, type Transaction } from "@/lib/finance";
import { compactMoney, money, shortDate } from "@/lib/utils";
import { Avatar, Progress, ScrollArea } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/states";
import { useData } from "@/components/layout/data-provider";
import { AddTransaction } from "./add-dialogs";
import { BusinessFilter } from "./business-filter";
import { bucketize } from "./bucketize";
import { CashflowChart } from "./lazy-cashflow-chart";
import { DateRangeFilter, periods, type RangeId } from "./date-range-filter";
import { FinancialSummary } from "./financial-summary";
import { MetricCard } from "./metric-card";
import { TransactionTable } from "./tables";

const change = (now: number, before: number | undefined) => (before ? ((now - before) / Math.abs(before)) * 100 : null);

export function Overview() {
  const { loans, transactions } = useData();
  const [range, setRange] = useState<RangeId>("30d");
  const [business, setBusiness] = useState("ทุกกิจการ");

  const scoped = transactions.filter((t) => business === "ทุกกิจการ" || t.business === business);
  const { start, end, previous } = periods(range, scoped.map((t) => t.date));
  const within = (from: string, to: string) => scoped.filter((t) => t.date >= from && t.date <= to);
  const rows = within(start, end);
  const before = previous ? within(previous.start, previous.end) : null;
  const series = bucketize(rows, start, end);

  const totals = (list: Transaction[]) => {
    const income = sumType(list, "INCOME");
    const expense = sumType(list, "EXPENSE");
    return { income, expense, net: income - expense };
  };
  const now = totals(rows);
  const past = before ? totals(before) : null;
  const outstanding = loans.reduce((s, l) => s + outstandingOf(l), 0);
  const overdueAmount = loans.filter((l) => statusOf(l) === "OVERDUE").reduce((s, l) => s + outstandingOf(l), 0);
  const note = previous ? "เทียบช่วงก่อนหน้า" : "ข้อมูลทั้งหมด";

  const attention = loans.filter((l) => ["OVERDUE", "DUE_SOON"].includes(statusOf(l))).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const byBusiness = businesses.map((name) => ({ name, income: sumType(transactions.filter((t) => t.business === name && t.date >= start && t.date <= end), "INCOME") }));
  const incomeTotal = byBusiness.reduce((s, b) => s + b.income, 0) || 1;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="page-title">ภาพรวมการเงิน</h1>
          <p className="mt-3 text-xs text-muted">{shortDate(start)} – {shortDate(end)} · ข้อมูลจากฐานข้อมูล</p>
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 max-md:w-full">
          <DateRangeFilter value={range} onChange={setRange} />
          {/* Phones use the + button in the tab bar unless a business is preselected. */}
          <div className={business === "ทุกกิจการ" ? "hidden md:block" : undefined}><AddTransaction business={business === "ทุกกิจการ" ? undefined : business} /></div>
        </div>
      </div>

      <BusinessFilter value={business} onChange={setBusiness}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3 xl:grid-cols-5 max-md:[&>*:last-child]:col-span-2">
            {[
              <MetricCard key="0" label="รายรับ" value={compactMoney(now.income)} change={change(now.income, past?.income)} note={note} series={series.map((s) => s.income)} />,
              <MetricCard key="1" label="รายจ่าย" value={compactMoney(now.expense)} change={change(now.expense, past?.expense)} note={note} series={series.map((s) => s.expense)} lowerIsBetter />,
              <MetricCard key="2" label="กระแสเงินสดสุทธิ" value={compactMoney(now.net)} change={change(now.net, past?.net)} note={note} series={series.map((s) => s.income - s.expense)} />,
              <MetricCard key="3" label="เงินต้นคงค้าง" value={compactMoney(outstanding)} note={`${loans.filter((l) => outstandingOf(l) > 0).length} สัญญา · ทุกกิจการ`} />,
              <MetricCard key="4" label="สัดส่วนเกินกำหนด" value={`${outstanding ? ((overdueAmount / outstanding) * 100).toFixed(1) : "0.0"}%`} note="ของเงินต้นคงค้าง" />,
            ].map((card, i) => (
              <motion.div key={i} className="grid min-w-0" initial={{ y: 8 }} animate={{ y: 0 }} transition={{ delay: i * 0.02, duration: 0.18 }}>{card}</motion.div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <CashflowChart series={series} />
            <div className="grid min-w-0 max-lg:order-first"><FinancialSummary /></div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card">
              <h2 className="section-title mb-2">รายการที่ต้องติดตาม</h2>
              <Accordion.Root type="single" collapsible className="divide-y">
                {attention.map((l) => (
                  <Accordion.Item key={l.id} value={l.id}>
                    <Accordion.Header>
                      <Accordion.Trigger className="group flex w-full items-center gap-3 py-4 text-left">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary"><TriangleAlert size={15} strokeWidth={1.6} /></span>
                        <span className="flex-1">{l.customer}<span className="label block">{statusOf(l) === "OVERDUE" ? "เกินกำหนด" : "ครบกำหนด"} {shortDate(l.dueDate)}</span></span>
                        <span className="tabular-nums">{money(installmentOf(l))}</span>
                        <Plus size={16} className="shrink-0 transition-transform group-data-[state=open]:rotate-45" />
                      </Accordion.Trigger>
                    </Accordion.Header>
                    <Accordion.Content className="pb-4 pl-11 text-muted">
                      <p>{l.id} · {l.phone} · คงเหลือ {money(outstandingOf(l))}</p>
                      <Link href="/collections" className="mt-2 inline-block text-foreground underline underline-offset-4">ไปหน้าเก็บเงิน</Link>
                    </Accordion.Content>
                  </Accordion.Item>
                ))}
              </Accordion.Root>
              {!attention.length && <EmptyState title="ไม่มีรายการเร่งด่วน" hint="ไม่มีสัญญาเกินกำหนดหรือใกล้ครบกำหนด" />}
            </section>

            <section className="card">
              <h2 className="section-title">รายรับแยกตามกิจการ</h2>
              <p className="label mt-1">ในช่วงวันที่ที่เลือก</p>
              <ul className="mt-4 space-y-4">
                {byBusiness.map((b) => {
                  const share = Math.round((b.income / incomeTotal) * 100);
                  return (
                    <li key={b.name}>
                      <div className="mb-1.5 flex justify-between gap-3"><span>{b.name}</span><span className="tabular-nums">{money(b.income)} <span className="text-muted">· {share}%</span></span></div>
                      <Progress value={share} label={`สัดส่วนรายรับ ${b.name}`} />
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <TransactionTable title="ธุรกรรมในช่วงนี้" rows={rows} />

          <section className="card">
            <h2 className="section-title mb-2">ความเคลื่อนไหวล่าสุด</h2>
            <ScrollArea className="max-h-72">
              <ul className="divide-y">
                {[...scoped].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-3 pr-2">
                    <Avatar name={t.business} className="size-8 bg-secondary" />
                    <div className="min-w-0 flex-1"><p className="truncate">{t.note}</p><p className="label">{t.business} · {shortDate(t.date)}</p></div>
                    <span className="tabular-nums">{t.type === "EXPENSE" ? "−" : "+"}{money(t.amount)}</span>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          </section>
        </div>
      </BusinessFilter>
    </>
  );
}
