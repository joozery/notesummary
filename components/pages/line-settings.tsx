"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CircleAlert, CircleCheck, Copy, ExternalLink, LoaderCircle, MessageCircle, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/overlays";
import { inputStyles } from "@/components/ui/controls";
import { PageTitle } from "./page-title";

type Field = "channelId" | "accessToken" | "channelSecret";
type LineSettings = {
  channelId: string;
  accessToken: string;
  channelSecret: string;
  webhookUrl: string;
  updatedAt: string | null;
  updatedBy: string | null;
  encryptionKeyConfigured: boolean;
  stored: Record<Field, boolean> & {
    channelIdEditable: boolean; channelIdDeletable: boolean;
    accessTokenEditable: boolean; accessTokenDeletable: boolean;
    channelSecretEditable: boolean; channelSecretDeletable: boolean;
  };
};

const fieldInfo: Record<Field, { title: string; hint: string; secret?: boolean }> = {
  channelId: { title: "Channel ID", hint: "ดูได้จาก LINE Developers > Basic settings" },
  accessToken: { title: "Channel access token (long-lived)", hint: "ไปที่ Messaging API > ล่างสุด กด Issue", secret: true },
  channelSecret: { title: "Channel secret", hint: "ดูได้จาก Basic settings ใช้ยืนยันว่า Webhook มาจาก LINE จริง", secret: true },
};

export function LineSettingsPage() {
  const [settings, setSettings] = useState<LineSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [editing, setEditing] = useState<Field | null>(null);
  const [editValue, setEditValue] = useState("");
  const [deleting, setDeleting] = useState<Field | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const result = await api<LineSettings>("/api/line/check");
      setSettings(result);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function openEdit(field: Field) {
    setEditValue("");
    setEditing(field);
    setError("");
  }

  async function saveField() {
    if (!editing) return;
    setError("");
    try {
      await api("/api/line/check", "PATCH", { field: editing, value: editValue });
      const label = fieldInfo[editing].title;
      setEditing(null);
      setEditValue("");
      setNotice(`บันทึก${label}แล้ว`);
      await load();
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  async function removeField() {
    if (!deleting) return;
    try {
      await api("/api/line/check", "DELETE", { field: deleting });
      setNotice(`ลบ${fieldInfo[deleting].title}แล้ว`);
      setDeleting(null);
      await load();
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  async function checkConnection() {
    setChecking(true);
    setError("");
    setNotice("");
    try {
      const result = await api<{ displayName: string; basicId: string | null }>("/api/line/check", "POST");
      setNotice(`เชื่อมต่อสำเร็จ · ${result.displayName}${result.basicId ? ` · ${result.basicId}` : ""}`);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setChecking(false);
    }
  }

  async function copyWebhook() {
    if (!settings?.webhookUrl) return;
    try {
      await navigator.clipboard.writeText(settings.webhookUrl);
      setNotice("คัดลอก Webhook URL แล้ว");
    } catch {
      setError("คัดลอกไม่สำเร็จ กรุณาเลือก URL แล้วคัดลอกเอง");
    }
  }

  const item = editing ? fieldInfo[editing] : null;

  return (
    <>
      <PageTitle title="ตั้งค่าบอท LINE" description="ตั้งค่าข้อมูล LINE Official Account และตรวจสอบการเชื่อมต่อบอท" action={
        <Link href="/settings" className="inline-flex h-10 items-center gap-2 rounded-full border bg-surface px-4 text-xs font-medium transition-colors hover:bg-secondary"><ArrowLeft size={15} /> ตั้งค่าระบบ</Link>
      } />

      <section className="max-w-5xl overflow-hidden rounded-2xl border bg-surface">
        <header className="flex flex-wrap items-center gap-4 border-b px-5 py-5 sm:px-7">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><MessageCircle size={22} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">LINE Official Account</h2>
            <p className="mt-1 text-xs leading-5 text-muted">ค่าประจำ Messaging API channel ของบอท จาก LINE Developers</p>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className={`rounded-md px-2.5 py-1.5 ${settings?.stored.accessToken ? "bg-emerald-50 text-emerald-700" : "bg-secondary text-muted"}`}>API {settings?.stored.accessToken ? "ตั้งค่าแล้ว" : "ยังไม่ตั้งค่า"}</span>
            <span className={`rounded-md px-2.5 py-1.5 ${settings?.stored.channelSecret ? "bg-emerald-50 text-emerald-700" : "bg-secondary text-muted"}`}>Channel Secret {settings?.stored.channelSecret ? "ตั้งค่าแล้ว" : "ยังไม่ตั้งค่า"}</span>
          </div>
        </header>

        <div className="space-y-5 px-5 py-5 sm:px-7">
          {(["channelId", "accessToken", "channelSecret"] as const).map((field) => {
            const info = fieldInfo[field];
            const value = settings?.[field] ?? "";
            const canEdit = settings?.stored[`${field}Editable` as "channelIdEditable" | "accessTokenEditable" | "channelSecretEditable"];
            const canDelete = settings?.stored[`${field}Deletable` as "channelIdDeletable" | "accessTokenDeletable" | "channelSecretDeletable"];
            return <div key={field}>
              <p className="text-sm font-medium">{info.title}</p>
              <div className="mt-2 flex min-h-10 items-center gap-2">
              <span className="min-w-0 flex-1 break-all font-mono text-sm">{loading ? "กำลังโหลด…" : value || "ยังไม่ได้ตั้งค่า"}</span>
                {canEdit && <Button variant="secondary" size="sm" onClick={() => openEdit(field)}><Pencil size={14} /> เปลี่ยน</Button>}
                {value && canDelete && <button type="button" onClick={() => setDeleting(field)} className="px-1 text-xs text-red-600 hover:underline">ลบ</button>}
              </div>
              <p className="mt-1 text-xs text-muted">เก็บ {info.hint}</p>
            </div>;
          })}

          <div>
            <p className="text-sm font-medium">Webhook URL</p>
            <div className="mt-2 flex min-h-11 items-center gap-2 rounded-lg border bg-secondary/40 px-3">
              <code className="min-w-0 flex-1 break-all text-xs">{settings?.webhookUrl || "กำลังโหลด…"}</code>
              <button type="button" aria-label="คัดลอก Webhook URL" onClick={copyWebhook} className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-foreground"><Copy size={16} /></button>
            </div>
            <p className="mt-1 text-xs text-muted">ใส่ใน Messaging API &gt; Webhook settings แล้วกด Verify จากนั้นเปิด “Use webhook” หลังตั้งค่า token และ secret ครบ</p>
          </div>

          {!settings?.encryptionKeyConfigured && <div role="note" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
            ก่อนบันทึก secret ต้องตั้ง <code className="font-mono">LINE_CONFIG_ENCRYPTION_KEY</code> เป็น secret สุ่มความยาวอย่างน้อย 32 ตัวในค่าลับของเซิร์ฟเวอร์หนึ่งครั้ง เพื่อเข้ารหัสค่าก่อนเก็บ
          </div>}

          <div className="flex flex-wrap gap-2 border-t pt-4">
            <Button variant="secondary" size="md" onClick={checkConnection} disabled={checking || loading || !settings?.stored.accessToken}>
              {checking ? <LoaderCircle size={15} className="animate-spin" /> : <ShieldCheck size={15} />}{checking ? "กำลังตรวจ…" : "ทดสอบการเชื่อมต่อ"}
            </Button>
          </div>

          {notice && <p role="status" className="flex items-center gap-2 text-xs text-emerald-700"><CircleCheck size={15} />{notice}</p>}
          {error && <p role="alert" className="flex items-center gap-2 text-xs text-red-700"><CircleAlert size={15} />{error}</p>}
          {settings?.updatedAt && <p className="text-xs text-muted">แก้ไขล่าสุด {new Date(settings.updatedAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}{settings.updatedBy ? ` โดย ${settings.updatedBy}` : ""}</p>}
        </div>
      </section>

      <section className="mt-4 max-w-5xl rounded-2xl border bg-surface p-5 sm:p-7">
        <h2 className="text-sm font-semibold">วิธีตั้งค่า LINE</h2>
        <ol className="mt-3 list-inside list-decimal space-y-2 text-xs leading-5 text-muted">
          <li>สร้าง LINE Official Account แล้วเปิด Messaging API</li>
          <li>ใน LINE Developers เปิด Basic settings เพื่อคัดลอก Channel ID และ Channel secret</li>
          <li>เปิด Messaging API เพื่อออก Channel access token แล้วใส่ค่าทีละช่องด้านบน</li>
          <li>กดทดสอบการเชื่อมต่อ จากนั้นตั้งค่า Webhook URL ใน LINE Developers และกด Verify</li>
          <li>เปิด Use webhook เมื่อทดสอบการเชื่อมต่อและ Verify URL ผ่านแล้ว</li>
        </ol>
        <a href="https://developers.line.biz/console/" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-xs underline underline-offset-4">เปิด LINE Developers <ExternalLink size={13} /></a>
        <div className="mt-4 rounded-xl bg-secondary/60 p-3 text-xs leading-5 text-muted">หน้านี้จัดการค่าประจำบอท LINE ส่วนการผูกผู้ใช้กับ LINE อยู่แยกอีกหน้า บอทรับข้อความตัวอักษรและบันทึกรายการหลังผู้ใช้ยืนยันได้ ส่วนรูปสลิปยังไม่รองรับ</div>
      </section>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} title={`ตั้งค่า${item?.title ?? "LINE"}`} description="ค่าลับจะแสดงแบบปิดบังหลังบันทึก" >
        <form onSubmit={(event) => { event.preventDefault(); void saveField(); }} className="space-y-4">
          <label className="block text-xs">{item?.title}
            <input autoFocus type={item?.secret ? "password" : "text"} autoComplete={item?.secret ? "new-password" : "off"} value={editValue} onChange={(event) => setEditValue(event.target.value)} placeholder={item?.secret ? "วางค่าใหม่ที่นี่" : "กรอกค่า"} className={`${inputStyles} mt-1.5 border`} />
          </label>
          {item?.secret && !settings?.encryptionKeyConfigured && <p className="text-xs leading-5 text-amber-800">ยังบันทึกไม่ได้จนกว่าจะตั้ง LINE_CONFIG_ENCRYPTION_KEY ฝั่งเซิร์ฟเวอร์</p>}
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEditing(null)}>ยกเลิก</Button><Button type="submit" disabled={!editValue.trim() || (Boolean(item?.secret) && !settings?.encryptionKeyConfigured)}>บันทึก</Button></div>
        </form>
      </Dialog>

      <ConfirmDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)} title={`ลบ${deleting ? fieldInfo[deleting].title : "ค่า"}?`} description="ระบบจะลบค่าที่บันทึกไว้ใน MoneyFlow" confirmLabel="ลบค่า" onConfirm={() => void removeField()} />
    </>
  );
}
