"use client";
import Link from "next/link";
import { Bell, ChevronDown, PanelLeft, LogOut, Settings, UserCog } from "lucide-react";
import { api } from "@/lib/api-client";
import { roleText } from "@/lib/auth";
import { loanStatusText, statusOf, sumType, installmentOf } from "@/lib/finance";
import { money, shortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, ScrollArea } from "@/components/ui/controls";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger, Popover, PopoverContent, PopoverTrigger } from "@/components/ui/overlays";
import { useData } from "./data-provider";
import { GlobalSearch } from "./global-search";

export function AppHeader({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const { loans, transactions, user } = useData();
  async function logout() {
    await api("/api/auth/logout", "POST", {}).catch(() => null);
    location.replace("/login");
  }
  const net = sumType(transactions, "INCOME") - sumType(transactions, "EXPENSE");
  const alerts = loans.filter((l) => ["OVERDUE", "DUE_SOON"].includes(statusOf(l)));
  return (
    <header className="sticky top-0 z-20 mb-4 flex items-center gap-2 border-b bg-surface px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] md:py-4 sm:gap-3 md:px-6 xl:px-8">
      <Button variant="ghost" size="icon" className="hidden md:inline-flex" onClick={onToggleSidebar} aria-label="ย่อหรือขยายเมนู"><PanelLeft size={18} strokeWidth={1.6} /></Button>
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <Link href="/accounts" className="hidden h-11 items-center gap-2 rounded-full border bg-surface px-4 lg:flex">
          <span className="label">ยอดสุทธิ</span><span className="font-medium tabular-nums">{money(net)}</span>
        </Link>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="secondary" size="icon" className="relative size-11" aria-label={`การแจ้งเตือน ${alerts.length} รายการ`}>
              <Bell size={18} strokeWidth={1.6} />
              {alerts.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex size-[18px] items-center justify-center rounded-full bg-primary text-[10px]">{alerts.length}</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent>
            <p className="section-title mb-2">การแจ้งเตือน</p>
            <ScrollArea className="max-h-64">
              <ul className="divide-y">
                {alerts.map((l) => (
                  <li key={l.id} className="py-3"><p className="font-medium">{loanStatusText[statusOf(l)]} · {l.customer}</p><p className="label mt-0.5">{money(installmentOf(l))} ครบกำหนด {shortDate(l.dueDate)}</p></li>
                ))}
              </ul>
              {!alerts.length && <p className="label py-3">ไม่มีรายการที่ต้องติดตาม</p>}
            </ScrollArea>
            <Link href="/collections" className="mt-2 block underline underline-offset-4">ดูรายการเก็บเงิน</Link>
          </PopoverContent>
        </Popover>
        <Dropdown>
          <DropdownTrigger className="flex items-center gap-2.5 rounded-full" aria-label="เมนูบัญชีผู้ใช้">
            <Avatar name={user.name} className="size-11" />
            <span className="hidden text-left leading-tight lg:block"><span className="block font-medium">{user.name}</span><span className="label">{roleText[user.role]}</span></span>
            <ChevronDown size={14} className="hidden lg:block" />
          </DropdownTrigger>
          <DropdownContent>
            <DropdownItem asChild><Link href="/settings"><Settings size={15} />ตั้งค่าระบบ</Link></DropdownItem>
            <DropdownItem asChild><Link href="/users"><UserCog size={15} />{user.role === "ADMIN" ? "จัดการผู้ใช้งาน" : "บัญชีของฉัน"}</Link></DropdownItem>
            <DropdownItem onSelect={logout}><LogOut size={15} />ออกจากระบบ</DropdownItem>
          </DropdownContent>
        </Dropdown>
      </div>
    </header>
  );
}
