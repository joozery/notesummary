"use client";
import * as Tabs from "@radix-ui/react-tabs";
import { businesses } from "@/lib/finance";

export function BusinessFilter({ value, onChange, children }: { value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return (
    <Tabs.Root value={value} onValueChange={onChange}>
      <Tabs.List aria-label="กิจการ" className="mb-4 flex gap-2 overflow-x-auto p-1">
        {["ทุกกิจการ", ...businesses].map((name) => (
          <Tabs.Trigger key={name} value={name} className="h-9 shrink-0 rounded-full border bg-surface px-4 text-xs transition-colors hover:bg-secondary data-[state=active]:border-foreground data-[state=active]:bg-primary data-[state=active]:font-medium">{name}</Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value={value} className="min-w-0 rounded-card">{children}</Tabs.Content>
    </Tabs.Root>
  );
}
