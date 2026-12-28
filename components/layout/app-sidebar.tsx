"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import * as Nav from "@radix-ui/react-navigation-menu";
import { ArrowLeftRight, Bell, Building2, CalendarDays, CalendarRange, Car, CircleDollarSign, Contact, FileText, HandCoins, LayoutGrid, Percent, Settings, Shirt, Ticket, UserCog, Wallet, Wrench, Landmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { Hint } from "@/components/ui/controls";
import { useData } from "./data-provider";

export const navGroups = [
  {
    title: "บัญชีการเงิน",
    items: [
      { href: "/", label: "แดชบอร์ด", icon: LayoutGrid },
      { href: "/transactions", label: "รายรับ / รายจ่าย", icon: ArrowLeftRight },
      { href: "/accounts", label: "บัญชีเงินสด / ธนาคาร", icon: Landmark },
      { href: "/reports", label: "รายงานสรุป", icon: FileText },
    ],
  },
  {
    title: "ธุรกิจ",
    items: [
      { href: "/loans", label: "เงินกู้", icon: HandCoins },
      { href: "/customers", label: "ลูกค้า", icon: Contact },
      { href: "/installments", label: "บัญชีรายงวด", icon: CalendarRange },
      { href: "/business/tire-shop", label: "ร้านยาง", icon: Wrench },
      { href: "/business/car-pawn", label: "จำนำรถ", icon: Car },
      { href: "/business/condo", label: "คอนโด", icon: Building2 },
      { href: "/business/dress-rental", label: "ร้านเช่าชุด", icon: Shirt },
      { href: "/business/lottery", label: "หวย", icon: Ticket },
      { href: "/personal", label: "เงินเดือนและส่วนตัว", icon: Wallet },
    ],
  },
  {
    title: "จัดการระบบ",
    items: [
      { href: "/collections", label: "แจ้งเตือนและเก็บเงิน", icon: Bell },
      { href: "/calendar", label: "ปฏิทินการเงิน", icon: CalendarDays },
      { href: "/profit-sharing", label: "ส่วนแบ่งผู้ร่วมงาน", icon: Percent },
      { href: "/users", label: "จัดการผู้ใช้งาน", icon: UserCog, adminOnly: true },
      { href: "/settings", label: "ตั้งค่าระบบ", icon: Settings },
    ],
  },
];
export const allNav = navGroups.flatMap((group) => group.items);

/** Hides administrator pages from staff. The API enforces this too. */
export function useNavGroups() {
  const admin = useData().user.role === "ADMIN";
  return navGroups.map((group) => ({ ...group, items: group.items.filter((item) => admin || !("adminOnly" in item)) }));
}

/** `labels` controls text visibility: "auto" shows an icon rail on tablet and full labels on desktop. */
export type SidebarMode = "auto" | "full" | "rail";

function NavList({ items, mode, onNavigate, label }: { items: typeof allNav; mode: SidebarMode; onNavigate?: () => void; label: string }) {
  const pathname = usePathname();
  return (
    <Nav.Root orientation="vertical" aria-label={label} className="w-full">
      <Nav.List className="flex flex-col gap-1">
        {items.map(({ href, label: name, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
          const link = (
            <Nav.Link asChild active={active}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-label={name}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative isolate flex h-9 w-full items-center gap-3 rounded-full px-3.5 text-[13px] transition-colors duration-150",
                  active ? "text-white" : "text-muted hover:bg-secondary hover:text-foreground",
                )}
              >
                {active && <motion.span layoutId="sidebar-active" aria-hidden className="absolute inset-0 -z-10 rounded-full bg-foreground" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                <Icon size={18} strokeWidth={1.6} className="shrink-0" />
                <span className={cn(mode === "rail" && "hidden", mode === "auto" && "hidden xl:inline")}>{name}</span>
              </Link>
            </Nav.Link>
          );
          return (
            <Nav.Item key={href}>
              {mode === "full" ? link : <Hint label={name} side="right">{link}</Hint>}
            </Nav.Item>
          );
        })}
      </Nav.List>
    </Nav.Root>
  );
}

export function AppSidebar({ mode, onNavigate }: { mode: SidebarMode; onNavigate?: () => void }) {
  const groups = useNavGroups();
  const labelClass = cn(mode === "rail" && "hidden", mode === "auto" && "hidden xl:inline");
  return (
    <div className="flex h-full flex-col">
      <Link href="/" onClick={onNavigate} aria-label="MoneyFlow หน้าแรก" className="flex shrink-0 items-center gap-2.5 px-4 py-5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary"><CircleDollarSign size={19} strokeWidth={1.75} /></span>
        <span className={cn("text-[17px] font-medium tracking-[-0.03em]", labelClass)}>MoneyFlow</span>
      </Link>
      {/* Only the menu scrolls. The sticky fade hints that more items sit below. */}
      <motion.div layoutScroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3">
      {groups.map((group) => (
        <div key={group.title} className="mb-4">
          <p className={cn("label mb-1.5 px-3.5", mode === "rail" && "hidden", mode === "auto" && "hidden xl:block")}>{group.title}</p>
          <NavList items={group.items} mode={mode} onNavigate={onNavigate} label={group.title} />
        </div>
      ))}
      <div aria-hidden className="pointer-events-none sticky bottom-0 h-10 bg-gradient-to-t from-background to-transparent" />
      </motion.div>
    </div>
  );
}
