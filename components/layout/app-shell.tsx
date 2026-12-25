"use client";
import { useState } from "react";
import { MotionConfig } from "framer-motion";
import * as Tooltip from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";
import { AppHeader } from "./app-header";
import { AppSidebar, type SidebarMode } from "./app-sidebar";
import { Skeleton } from "@/components/ui/states";
import { DataProvider } from "./data-provider";
import { MobileNav } from "./mobile-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<SidebarMode>("auto");

  function toggleSidebar() {
    setMode((current) => {
      const expanded = current === "full" || (current === "auto" && window.matchMedia("(min-width: 1280px)").matches);
      return expanded ? "rail" : "full";
    });
  }

  const width = { auto: "md:w-[72px] xl:w-56", full: "md:w-56", rail: "md:w-[72px]" }[mode];
  const offset = { auto: "md:pl-[72px] xl:pl-56", full: "md:pl-56", rail: "md:pl-[72px]" }[mode];

  return (
    <MotionConfig reducedMotion="user">
    <Tooltip.Provider delayDuration={200}>
      <DataProvider fallback={<div role="status" aria-label="กำลังโหลด" className="mx-auto max-w-5xl space-y-4 p-6"><Skeleton className="h-20 max-w-md" /><Skeleton className="h-44" /><Skeleton className="h-96" /></div>}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2">ข้ามไปยังเนื้อหา</a>
        <aside className={cn("fixed inset-y-0 left-0 z-30 hidden border-r bg-background md:block", width)}>
          <AppSidebar mode={mode} />
        </aside>
        <div className={cn("min-h-dvh", offset)}>
          <AppHeader onToggleSidebar={toggleSidebar} />
          <main id="main" className="mx-auto min-w-0 max-w-[1600px] px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-10 md:pt-2 md:px-6 xl:px-8">{children}</main>
        </div>
        <MobileNav />
      </DataProvider>
    </Tooltip.Provider>
    </MotionConfig>
  );
}
