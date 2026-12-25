"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { inputStyles, Switch } from "@/components/ui/controls";
import { PageTitle } from "./page-title";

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
