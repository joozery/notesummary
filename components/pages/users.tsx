"use client";
import { useCallback, useEffect, useState } from "react";
import { KeyRound, Trash2 } from "lucide-react";
import { api } from "@/lib/api-client";
import { roleText, type SessionUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/controls";
import { ConfirmDialog } from "@/components/ui/overlays";
import { useData } from "@/components/layout/data-provider";
import { RecordDialog, type Input } from "@/components/dashboard/record-dialog";
import { PageTitle } from "./page-title";

export function UsersPage() {
  const { user } = useData();
  const admin = user.role === "ADMIN";
  const [rows, setRows] = useState<SessionUser[]>(admin ? [] : [user]);
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState<SessionUser | null>(null);

  const load = useCallback(async () => {
    if (admin) await api<SessionUser[]>("/api/users").then(setRows, (e) => setMessage(e.message));
  }, [admin]);
  useEffect(() => { load(); }, [load]);

  async function run(url: string, method: string, body: unknown, done: string) {
    try {
      await api(url, method, body);
      setMessage(done);
      await load();
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  const password: Input = { name: "password", label: "รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)", type: "password" };

  return (
    <>
      <PageTitle title={admin ? "จัดการผู้ใช้งาน" : "บัญชีของฉัน"} description={admin ? "บัญชีที่เข้าใช้งาน MoneyFlow ได้" : "เปลี่ยนรหัสผ่านของคุณ"} action={admin && (
        <RecordDialog trigger="เพิ่มผู้ใช้" title="เพิ่มผู้ใช้" description="แจ้งรหัสผ่านให้เจ้าของบัญชีเอง"
          inputs={[{ name: "name", label: "ชื่อที่แสดง" }, { name: "username", label: "ชื่อผู้ใช้ (ภาษาอังกฤษ)" }, { ...password, label: "รหัสผ่าน (อย่างน้อย 8 ตัว)" }, { name: "role", label: "สิทธิ์", options: [["STAFF", roleText.STAFF], ["ADMIN", roleText.ADMIN]] }]}
          onSubmit={(v) => run("/api/users", "POST", v, `เพิ่ม ${v.name} แล้ว`)} />
      )} />
      <p role="status" className="mb-3 min-h-5">{message}</p>
      <section className="card">
        <ul className="divide-y">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-3 py-3.5">
              <Avatar name={row.name} className="bg-secondary" />
              <div className="min-w-32 flex-1"><p className="font-medium">{row.name}{row.id === user.id && " (คุณ)"}</p><p className="label">@{row.username}</p></div>
              <span className={cn("rounded-full px-2.5 py-1 text-[11px]", row.role === "ADMIN" ? "bg-primary" : "bg-secondary")}>{roleText[row.role]}</span>
              <RecordDialog trigger="เปลี่ยนรหัส" title={`เปลี่ยนรหัสผ่านของ ${row.name}`} description="อุปกรณ์อื่นที่ล็อกอินอยู่จะถูกออกจากระบบ"
                inputs={row.id === user.id ? [{ name: "current", label: "รหัสผ่านปัจจุบัน", type: "password" }, password] : [password]}
                renderTrigger={(open) => <Button variant="secondary" onClick={open}><KeyRound size={14} />เปลี่ยนรหัส</Button>}
                onSubmit={(v) => run(`/api/users/${row.id}/password`, "PUT", v, "เปลี่ยนรหัสผ่านแล้ว")} />
              {admin && row.id !== user.id && <Button variant="ghost" size="icon" aria-label={`ลบ ${row.name}`} onClick={() => setDeleting(row)}><Trash2 size={16} /></Button>}
            </li>
          ))}
        </ul>
      </section>
      <ConfirmDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)} title={`ลบ ${deleting?.name}?`} description="บัญชีนี้จะเข้าใช้งานไม่ได้อีก" confirmLabel="ลบ"
        onConfirm={() => { if (deleting) run(`/api/users/${deleting.id}`, "DELETE", {}, "ลบผู้ใช้แล้ว"); setDeleting(null); }} />
    </>
  );
}
