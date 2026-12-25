import { CircleAlert, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-card bg-secondary", className)} />;
}

export function EmptyState({ title, hint, action }: { title: string; hint: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
      <Inbox size={24} strokeWidth={1.5} />
      <p className="text-sm font-medium">{title}</p>
      <p className="max-w-xs text-xs text-muted">{hint}</p>
      {action}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="card flex flex-col items-center gap-3 py-16 text-center">
      <CircleAlert size={28} strokeWidth={1.5} />
      <p className="section-title">โหลดหน้านี้ไม่สำเร็จ</p>
      <p className="text-muted">ข้อมูลของคุณไม่ได้เปลี่ยนแปลง ลองโหลดอีกครั้ง</p>
      <Button onClick={onRetry}>ลองอีกครั้ง</Button>
    </div>
  );
}
