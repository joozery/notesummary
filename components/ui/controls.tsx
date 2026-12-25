"use client";
import * as AvatarPrimitive from "@radix-ui/react-avatar";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import * as ProgressPrimitive from "@radix-ui/react-progress";
import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area";
import * as SelectPrimitive from "@radix-ui/react-select";
import * as SeparatorPrimitive from "@radix-ui/react-separator";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Check, ChevronDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export const inputStyles = "h-10 w-full rounded-xl border border-transparent bg-secondary px-3 text-[13px] placeholder:text-muted focus:border-foreground focus:bg-surface";

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(" ").map((part) => part[0]).slice(0, 2).join("");
  return (
    <AvatarPrimitive.Root className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-medium", className)}>
      <AvatarPrimitive.Fallback>{initials}</AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}

export function Checkbox(props: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className="flex size-[18px] items-center justify-center rounded-md border border-muted bg-surface data-[state=checked]:border-foreground data-[state=checked]:bg-foreground data-[state=indeterminate]:border-foreground data-[state=indeterminate]:bg-foreground"
      {...props}
    >
      <CheckboxPrimitive.Indicator className="text-white">
        {props.checked === "indeterminate" ? <Minus size={12} strokeWidth={2.5} /> : <Check size={12} strokeWidth={2.5} />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export function Switch(props: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root className="relative h-6 w-11 shrink-0 rounded-full bg-muted transition-colors data-[state=checked]:bg-foreground" {...props}>
      <SwitchPrimitive.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-primary" />
    </SwitchPrimitive.Root>
  );
}

export function Progress({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <ProgressPrimitive.Root value={value} aria-label={label} className={cn("h-2 overflow-hidden rounded-full bg-secondary", className)}>
      <ProgressPrimitive.Indicator className="h-full rounded-full bg-foreground transition-all duration-200" style={{ width: `${value}%` }} />
    </ProgressPrimitive.Root>
  );
}

export function Separator({ className }: { className?: string }) {
  return <SeparatorPrimitive.Root className={cn("h-px w-full bg-border", className)} />;
}

export function ScrollArea({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <ScrollAreaPrimitive.Root className="overflow-hidden">
      <ScrollAreaPrimitive.Viewport className={cn("w-full", className)}>{children}</ScrollAreaPrimitive.Viewport>
    </ScrollAreaPrimitive.Root>
  );
}

export function Hint({ label, children, side = "top" }: { label: string; children: React.ReactNode; side?: "top" | "right" | "bottom" }) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content side={side} sideOffset={8} className="z-50 rounded-lg bg-foreground px-2.5 py-1.5 text-[11px] text-white animate-in fade-in-0">
          {label}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

export type Option = string | readonly [value: string, label: string];

/** Works controlled (value) or as a form field (name + defaultValue). */
export function Select({ value, defaultValue, name, onValueChange, options, label, className }: {
  value?: string; defaultValue?: string; name?: string; onValueChange?: (value: string) => void; options: readonly Option[]; label: string; className?: string;
}) {
  return (
    <SelectPrimitive.Root value={value} defaultValue={defaultValue} name={name} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger aria-label={label} className={cn("inline-flex h-10 items-center justify-between gap-2 rounded-xl bg-secondary px-3 text-xs", className)}>
        <span className="truncate"><SelectPrimitive.Value /></span>
        <SelectPrimitive.Icon><ChevronDown size={14} /></SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content position="popper" sideOffset={6} collisionPadding={12} className="z-[60] max-h-[min(20rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-2xl border bg-surface p-1.5 animate-in fade-in-0">
          <SelectPrimitive.Viewport>
            {options.map((option) => {
              const [key, text] = typeof option === "string" ? [option, option] : option;
              return (
                <SelectPrimitive.Item key={key} value={key} className="flex h-10 cursor-pointer items-center justify-between gap-4 rounded-xl px-3 text-[13px] outline-none data-[highlighted]:bg-secondary md:h-9 md:text-xs">
                  <SelectPrimitive.ItemText>{text}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator><Check size={14} /></SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              );
            })}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
