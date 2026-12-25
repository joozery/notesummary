"use client";
import { useState } from "react";
import { Mail, Phone, Search, Trash2 } from "lucide-react";
import { outstandingOf } from "@/lib/finance";
import { money } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/controls";
import { ConfirmDialog } from "@/components/ui/overlays";
import { EmptyState } from "@/components/ui/states";
import { useData } from "@/components/layout/data-provider";
import { RecordDialog } from "@/components/dashboard/record-dialog";
import { PageTitle } from "./page-title";

export function CustomersPage({ initialQuery = "" }: { initialQuery?: string }) {
  const { customers, loans, add, remove } = useData();
  const [query, setQuery] = useState(initialQuery);
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null);
  const visible = customers.filter((c) => `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <PageTitle title="ลูกค้า" description={`ลูกค้าทั้งหมด ${customers.length} ราย`} action={
        <RecordDialog trigger="เพิ่มลูกค้า" title="เพิ่มลูกค้า" description="ข้อมูลติดต่อของลูกค้า"
          inputs={[{ name: "name", label: "ชื่อ-นามสกุล" }, { name: "phone", label: "เบอร์โทรศัพท์", type: "tel" }, { name: "email", label: "อีเมล", type: "email", required: false }]}
          onSubmit={(v) => add("customers", { name: v.name, phone: v.phone, email: v.email })} />
      } />
      <div className="relative mb-4 max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-4 top-3.5 text-muted" />
        <input aria-label="ค้นหาลูกค้า" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ค้นหาลูกค้า..." className="h-11 w-full rounded-full border bg-surface pl-11 pr-4 placeholder:text-muted" />
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((c) => {
          const own = loans.filter((l) => l.customer === c.name);
          return (
            <li key={c.id} className="card">
              <div className="flex items-center gap-3">
                <Avatar name={c.name} className="bg-secondary" />
                <h2 className="min-w-0 flex-1 truncate text-[15px] font-medium">{c.name}</h2>
                <Button variant="ghost" size="icon" aria-label={`ลบ ${c.name}`} onClick={() => setDeleting(c)}><Trash2 size={16} strokeWidth={1.6} /></Button>
              </div>
              <div className="mt-3 space-y-1 text-muted">
                <p className="flex items-center gap-2"><Phone size={13} />{c.phone}</p>
                <p className="flex items-center gap-2 truncate"><Mail size={13} />{c.email || "—"}</p>
              </div>
              <p className="label mt-4">ยอดคงค้าง · {own.length} สัญญา</p>
              <p className="text-[32px] tracking-[-0.03em] tabular-nums">{money(own.reduce((s, l) => s + outstandingOf(l), 0))}</p>
            </li>
          );
        })}
      </ul>
      {!visible.length && <div className="card"><EmptyState title="ไม่พบลูกค้า" hint="ลองค้นหาด้วยคำอื่น" /></div>}
      <ConfirmDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)} title={`ลบ ${deleting?.name}?`} description="ลบเฉพาะข้อมูลติดต่อ สัญญาเงินกู้ยังอยู่" confirmLabel="ลบ"
        onConfirm={() => { if (deleting) remove("customers", [deleting.id]); setDeleting(null); }} />
    </>
  );
}
