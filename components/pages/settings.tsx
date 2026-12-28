"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { inputStyles, Switch } from "@/components/ui/controls";
import { PageTitle } from "./page-title";
import Link from "next/link";
import { ArrowRight, Eye, Link2, MessageCircle, ScanLine } from "lucide-react";

export function SettingsPage() {
  const [settings, setSettings] = useState<{ workspace: string; remind: boolean } | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<{ workspace: string; remind: boolean }>("/api/settings").then(setSettings, (error) => setMessage(error.message));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/api/settings", "PUT", settings);
      setMessage("บันทึกแล้ว");
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  const change = (patch: Partial<{ workspace: string; remind: boolean }>) => { setSettings((s) => s && { ...s, ...patch }); setMessage(""); };

  return (
    <>
      <PageTitle title="ตั้งค่าระบบ" description="ข้อมูลพื้นที่ทำงานและการแจ้งเตือน" />
      <Link href="/settings/line" className="card mb-4 flex max-w-2xl items-center gap-3 transition-colors hover:bg-secondary/50">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-secondary"><MessageCircle size={18} /></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-medium">ตั้งค่า LINE</span><span className="mt-1 block text-xs text-muted">ตรวจสถานะบัญชีและทดสอบ Access Token</span></span>
        <ArrowRight size={17} className="text-muted" />
      </Link>
      <Link href="/settings/line-account" className="card mb-4 flex max-w-2xl items-center gap-3 transition-colors hover:bg-secondary/50">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-secondary"><Link2 size={18} /></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-medium">ผูกผู้ใช้กับ LINE</span><span className="mt-1 block text-xs text-muted">ระบุชื่อผู้บันทึก โดยใช้บัญชีรายรับรายจ่ายรวมชุดเดียวกัน</span></span>
        <ArrowRight size={17} className="text-muted" />
      </Link>
      <Link href="/settings/line-preview" className="card mb-4 flex max-w-2xl items-center gap-3 transition-colors hover:bg-secondary/50">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-secondary"><Eye size={18} /></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-medium">ตัวอย่างข้อความตอบกลับ LINE</span><span className="mt-1 block text-xs text-muted">ดูหน้าการ์ดและลองกดปุ่มก่อนเปลี่ยนบอทจริง</span></span>
        <ArrowRight size={17} className="text-muted" />
      </Link>
      <Link href="/settings/slip" className="card mb-4 flex max-w-2xl items-center gap-3 transition-colors hover:bg-secondary/50">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-secondary"><ScanLine size={18} /></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-medium">ตั้งค่าการอ่านสลิป</span><span className="mt-1 block text-xs text-muted">ตั้งค่า OCR และบัญชีของกิจการเพื่อตรวจทิศทางเงินเข้าออก</span></span>
        <ArrowRight size={17} className="text-muted" />
      </Link>
      {settings ? (
        <form onSubmit={save} className="card max-w-2xl space-y-4 sm:p-6">
          <label className="block text-xs">ชื่อพื้นที่ทำงาน<input required value={settings.workspace} onChange={(e) => change({ workspace: e.target.value })} className={`${inputStyles} mt-1.5`} /></label>
          <div className="flex items-center justify-between gap-4">
            <div><p id="remind" className="font-medium">แจ้งเตือนก่อนถึงกำหนด</p><p className="label">บันทึกค่าไว้ ยังไม่มีการส่งข้อความจริง</p></div>
            <Switch aria-labelledby="remind" checked={settings.remind} onCheckedChange={(remind) => change({ remind })} />
          </div>
          <div className="flex items-center gap-3"><Button type="submit" size="md">บันทึกการตั้งค่า</Button><span role="status" className="label">{message}</span></div>
        </form>
      ) : (
        <p role="status" className="text-muted">{message || "กำลังโหลด..."}</p>
      )}
    </>
  );
}
