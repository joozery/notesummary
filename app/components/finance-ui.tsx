import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-[11px] font-bold uppercase tracking-[.16em] text-[#23684f]">{eyebrow}</p><h1 className="text-[29px] font-semibold tracking-tight text-[#182b27]">{title}</h1><p className="mt-2 text-sm text-[#71827d]">{description}</p></div>{action}</div>;
}

export function StatCard({ label, value, change, icon, positive = true }: { label: string; value: string; change: string; icon: React.ReactNode; positive?: boolean }) {
  return <div className="rounded-2xl border border-[#e3e9e6] bg-white p-5 shadow-[0_4px_16px_rgba(25,62,52,.05)]"><div className="flex items-start justify-between"><div><p className="text-xs text-[#71827d]">{label}</p><p className="mt-3 text-[25px] font-semibold tracking-tight text-[#182b27]">{value}</p></div><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eaf5ef] text-[#23684f]">{icon}</span></div><div className={`mt-4 flex items-center gap-1 text-[11px] ${positive ? "text-[#16a34a]" : "text-[#dc2626]"}`}>{positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{change}<span className="ml-1 text-[#71827d]">เทียบกับเดือนที่แล้ว</span></div></div>;
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) { return <section className={`rounded-2xl border border-[#e3e9e6] bg-white p-5 shadow-[0_4px_16px_rgba(25,62,52,.05)] ${className}`}>{children}</section>; }

export function StatusBadge({ status, children }: { status: "success" | "warning" | "danger" | "info"; children: React.ReactNode }) { const styles = { success: "bg-green-50 text-green-700", warning: "bg-amber-50 text-amber-700", danger: "bg-red-50 text-red-700", info: "bg-blue-50 text-blue-700" }; return <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${styles[status]}`}>{children}</span>; }

export function EmptyState({ title, description }: { title: string; description: string }) { return <div className="rounded-xl border border-dashed border-[#b9d8c7] bg-[#fbfdfc] p-10 text-center"><p className="text-sm font-semibold text-[#182b27]">{title}</p><p className="mt-2 text-xs text-[#71827d]">{description}</p></div>; }
