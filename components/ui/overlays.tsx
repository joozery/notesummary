"use client";
import * as AlertPrimitive from "@radix-ui/react-alert-dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const overlay = "fixed inset-0 z-50 bg-foreground/40 data-[state=open]:animate-in data-[state=open]:fade-in-0";
// Phones get a bottom sheet; from md up the panel is centred with auto margins (no transform to animate away).
const panel = "fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-card bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] data-[state=open]:animate-in data-[state=open]:fade-in-0 max-md:data-[state=open]:slide-in-from-bottom md:inset-0 md:m-auto md:h-fit md:max-h-[90dvh] md:w-[calc(100%-2rem)] md:max-w-md md:rounded-card md:p-6";
const handle = <div aria-hidden className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-border md:hidden" />;

export function Dialog({ open, onOpenChange, title, description, children, tall }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; children: React.ReactNode;
  /** Full-height on phones, so a focused field stays above the keyboard. */
  tall?: boolean;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={overlay} />
        <DialogPrimitive.Content className={cn(panel, tall && "max-md:h-[92dvh]")}>
          {handle}
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <DialogPrimitive.Title className="section-title">{title}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-1 text-xs text-muted">{description}</DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close asChild><Button variant="ghost" size="icon" aria-label="ปิด"><X size={18} /></Button></DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel: string; onConfirm: () => void;
}) {
  return (
    <AlertPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertPrimitive.Portal>
        <AlertPrimitive.Overlay className={overlay} />
        <AlertPrimitive.Content className={panel}>
          {handle}
          <AlertPrimitive.Title className="section-title">{title}</AlertPrimitive.Title>
          <AlertPrimitive.Description className="mt-2 text-muted">{description}</AlertPrimitive.Description>
          <div className="mt-6 flex justify-end gap-2 max-md:[&>button]:h-11 max-md:[&>button]:flex-1">
            <AlertPrimitive.Cancel asChild><Button variant="ghost">ยกเลิก</Button></AlertPrimitive.Cancel>
            <AlertPrimitive.Action asChild><Button onClick={onConfirm}>{confirmLabel}</Button></AlertPrimitive.Action>
          </div>
        </AlertPrimitive.Content>
      </AlertPrimitive.Portal>
    </AlertPrimitive.Root>
  );
}

export const Dropdown = DropdownPrimitive.Root;
export const DropdownTrigger = DropdownPrimitive.Trigger;
export function DropdownContent({ className, ...props }: React.ComponentProps<typeof DropdownPrimitive.Content>) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content align="end" sideOffset={8} className={cn("z-50 min-w-48 rounded-2xl border bg-surface p-1.5 animate-in fade-in-0", className)} {...props} />
    </DropdownPrimitive.Portal>
  );
}
export function DropdownItem({ className, ...props }: React.ComponentProps<typeof DropdownPrimitive.Item>) {
  return <DropdownPrimitive.Item className={cn("flex h-9 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-xs outline-none data-[highlighted]:bg-secondary data-[disabled]:opacity-40", className)} {...props} />;
}

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export function PopoverContent({ className, ...props }: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content align="end" sideOffset={8} collisionPadding={12} className={cn("z-50 w-72 rounded-card border bg-surface p-4 animate-in fade-in-0", className)} {...props} />
    </PopoverPrimitive.Portal>
  );
}
