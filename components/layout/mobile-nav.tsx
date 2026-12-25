"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeftRight, Bell, LayoutGrid, Menu, Plus } from "lucide-react";
import { statusOf } from "@/lib/finance";
import { cn } from "@/lib/utils";
import { Dialog } from "@/components/ui/overlays";
import { AddTransaction } from "@/components/dashboard/add-dialogs";
import { useNavGroups } from "./app-sidebar";
import { useData } from "./data-provider";

const item = "relative flex h-14 flex-col items-center justify-center gap-0.5 text-[11px]";

/** Phone-only tab bar with a centre add button and a menu sheet. */
export function MobileNav() {
  const pathname = usePathname();
  const { loans } = useData();
  const navGroups = useNavGroups();
  const [menu, setMenu] = useState(false);
  const alerts = loans.filter((l) => ["OVERDUE", "DUE_SOON"].includes(statusOf(l))).length;

  const tab = (href: string, label: string, Icon: typeof Bell, badge = 0) => {
    const active = pathname === href;
    return (
      <Link href={href} aria-current={active ? "page" : undefined} className={cn(item, active ? "text-foreground" : "text-muted")}>
        <span className="relative isolate flex h-7 w-12 items-center justify-center">
          {active && <motion.span layoutId="tab-active" aria-hidden className="absolute inset-0 -z-10 rounded-full bg-primary" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
          <Icon size={20} strokeWidth={1.7} />
        </span>
        {label}
        {badge > 0 && <span className="absolute right-[22%] top-1 flex size-4 items-center justify-center rounded-full bg-foreground text-[9px] text-white">{badge}</span>}
      </Link>
    );
  };

  return (
    <>
      <nav aria-label="เมนูหลักบนมือถือ" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {tab("/", "หน้าแรก", LayoutGrid)}
        {tab("/transactions", "รายการ", ArrowLeftRight)}
        <div className="flex justify-center">
          <AddTransaction renderTrigger={(open) => (
            <motion.button whileTap={{ scale: 0.9 }} type="button" onClick={open} aria-label="เพิ่มรายการเงิน" className="-mt-5 flex size-14 items-center justify-center rounded-full border-4 border-surface bg-foreground text-white"><Plus size={24} /></motion.button>
          )} />
        </div>
        {tab("/collections", "เก็บเงิน", Bell, alerts)}
        <button type="button" onClick={() => setMenu(true)} aria-label="เปิดเมนู" aria-haspopup="dialog" className={cn(item, "text-muted")}>
          <span className="flex h-7 items-center"><Menu size={20} strokeWidth={1.7} /></span>เมนู
        </button>
      </nav>

      <Dialog open={menu} onOpenChange={setMenu} title="เมนู" description="ทุกส่วนของ MoneyFlow">
        {navGroups.map((group) => (
          <div key={group.title} className="mb-4">
            <p className="label mb-2">{group.title}</p>
            <ul className="grid grid-cols-3 gap-2">
              {group.items.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} onClick={() => setMenu(false)} aria-current={pathname === href ? "page" : undefined}
                    className={cn("flex h-full min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border px-1 py-2 text-center text-[11px] leading-tight active:bg-secondary", pathname === href && "border-foreground bg-primary")}>
                    <Icon size={20} strokeWidth={1.6} />{label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Dialog>
    </>
  );
}
