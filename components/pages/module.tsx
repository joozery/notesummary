"use client";
import { isoDate } from "@/lib/finance";
import { money, shortDate } from "@/lib/utils";
import { useData } from "@/components/layout/data-provider";
import { DataTable } from "@/components/dashboard/data-table";
import { RecordDialog } from "@/components/dashboard/record-dialog";
import { PageTitle } from "./page-title";

/** Simple record list for modules that have no dedicated data model yet. */
export function ModulePage({ module, title }: { module: string; title: string }) {
  const { records, add, remove } = useData();
  return (
    <>
      <PageTitle title={title} description={`จัดการข้อมูลของ${title}`} action={
        <RecordDialog trigger="เพิ่มรายการ" title={`เพิ่มรายการ: ${title}`} description="บันทึกในโมดูลนี้เท่านั้น"
          inputs={[{ name: "name", label: "ชื่อรายการ/ผู้เกี่ยวข้อง" }, { name: "amount", label: "จำนวนเงิน (บาท)", type: "number", min: 0 }, { name: "date", label: "วันที่", type: "date", value: () => isoDate() }, { name: "note", label: "รายละเอียด", required: false }]}
          onSubmit={(v) => add("records", { module, name: v.name, amount: Number(v.amount), date: v.date, note: v.note })} />
      } />
      <DataTable title="รายการ" rows={records.filter((r) => r.module === module)} filename={`moneyflow-${module}.csv`} onDelete={(ids) => remove("records", ids)}
        fields={[
          { key: "name", header: "ชื่อรายการ", value: (r) => r.name },
          { key: "amount", header: "จำนวนเงิน", value: (r) => r.amount, cell: (r) => money(r.amount) },
          { key: "date", header: "วันที่", value: (r) => r.date, cell: (r) => shortDate(r.date) },
          { key: "note", header: "รายละเอียด", value: (r) => r.note },
        ]} />
    </>
  );
}
