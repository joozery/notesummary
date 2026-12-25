"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Dialog } from "@/components/ui/overlays";
import { inputStyles } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/states";
import { allNav } from "./app-sidebar";
import { useData } from "./data-provider";

export function GlobalSearch() {
  const router = useRouter();
  const { loans, customers, transactions } = useData();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = (value: string) => encodeURIComponent(value);
  const entries = [
    ...allNav.map((n) => ({ key: n.href, title: n.label, kind: "หน้า", href: n.href })),
    ...customers.map((c) => ({ key: c.id, title: c.name, kind: "ลูกค้า", href: `/customers?q=${q(c.name)}` })),
    ...loans.map((l) => ({ key: l.id, title: `${l.id} · ${l.customer}`, kind: "สัญญา", href: `/loans?q=${q(l.id)}` })),
    ...transactions.map((t) => ({ key: t.id, title: `${t.note} · ${t.business}`, kind: "รายการ", href: `/transactions?q=${q(t.id)}` })),
  ];
  const results = entries.filter((e) => e.title.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8);

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="ค้นหา (Command หรือ Control K)" className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border bg-surface px-4 text-muted transition-colors hover:bg-secondary md:max-w-sm">
        <Search size={17} strokeWidth={1.6} className="shrink-0" />
        <span className="truncate">ค้นหาทุกอย่าง</span>
        <kbd className="ml-auto hidden rounded-md bg-secondary px-1.5 py-0.5 font-sans text-[11px] sm:block">⌘K</kbd>
      </button>
      <Dialog tall open={open} onOpenChange={setOpen} title="ค้นหา" description="หน้า ลูกค้า สัญญาเงินกู้ และรายการเงิน">
        <form onSubmit={(e) => { e.preventDefault(); if (results[0]) go(results[0].href); }}>
          <input autoFocus aria-label="คำค้นหา" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="พิมพ์เพื่อค้นหา…" className={inputStyles} />
        </form>
        <ul className="mt-3">
          {results.map((r) => (
            <li key={r.key}>
              <button type="button" onClick={() => go(r.href)} className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-secondary">
                <span className="truncate">{r.title}</span><span className="label">{r.kind}</span>
              </button>
            </li>
          ))}
        </ul>
        {results.length === 0 && <EmptyState title="ไม่พบผลลัพธ์" hint={`ไม่มีข้อมูลที่ตรงกับ “${query}”`} />}
      </Dialog>
    </>
  );
}
