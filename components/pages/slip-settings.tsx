"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CircleAlert, CircleCheck, LoaderCircle, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { businesses } from "@/lib/finance";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { inputStyles } from "@/components/ui/controls";
import { PageTitle } from "./page-title";

type Account = { id: string; bank: string; holderName: string; identifier: string; identifierPreview?: string; business: string; businessOptions?: string[]; categoriesByBusiness?: Record<string, string[]>; categories?: string[] };
type Settings = { accounts: Account[]; encryptionKeyConfigured: boolean; updatedAt: string | null; updatedBy: string | null };

export function SlipSettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const result = await api<Settings>("/api/line/slip-settings");
      setSettings(result);
      setAccounts(result.accounts.map((account) => ({ ...account, identifier: "", businessOptions: account.businessOptions?.length ? account.businessOptions : [account.business], categoriesByBusiness: account.categoriesByBusiness ?? (account.categories?.length ? { [account.business]: account.categories } : {}) })));
    } catch (cause) { setError((cause as Error).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  function updateAccount(index: number, patch: Partial<Account>) {
    setAccounts((current) => current.map((account, i) => i === index ? { ...account, ...patch } : account));
    setNotice("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api("/api/line/slip-settings", "PUT", { accounts: accounts.map(({ id, bank, holderName, identifier, business, businessOptions, categoriesByBusiness }) => ({ id, bank, holderName, identifier, business: businessOptions?.[0] ?? business, businessOptions, categoriesByBusiness })) });
      setNotice("บันทึกการตั้งค่าแล้ว");
      await load();
    } catch (cause) { setError((cause as Error).message); }
    finally { setSaving(false); }
  }

  async function testConnection() {
    setChecking(true);
    setError("");
    setNotice("");
    try {
      await api("/api/line/slip-settings", "POST", { action: "test" });
      setNotice("ระบบ OCR ภาษาไทยพร้อมใช้งานบนเซิร์ฟเวอร์แล้ว");
    } catch (cause) { setError((cause as Error).message); }
    finally { setChecking(false); }
  }

  return <>
    <PageTitle title="ตั้งค่าการอ่านสลิป" description="ตั้งค่า OCR และบัญชีของกิจการ เพื่อช่วยตรวจว่ารายการในสลิปเป็นเงินเข้าหรือเงินออก" action={
      <Link href="/settings" className="inline-flex h-10 items-center gap-2 rounded-full border bg-surface px-4 text-xs font-medium transition-colors hover:bg-secondary"><ArrowLeft size={15} /> ตั้งค่าระบบ</Link>
    } />

    <form onSubmit={save} className="max-w-3xl space-y-4">
      <section className="card space-y-4 sm:p-6">
        <div>
          <h2 className="section-title">อ่านข้อความจากรูป</h2>
          <p className="mt-1 text-xs leading-5 text-muted">ใช้ Tesseract OCR ภาษาไทยและอังกฤษ ประมวลผลบนเซิร์ฟเวอร์ ไม่ต้องใช้ API key หรือจ่ายค่าบริการต่อภาพ โมเดลภาษาจะดาวน์โหลดตอนเริ่มใช้ครั้งแรก</p>
        </div>
        {!settings?.encryptionKeyConfigured && <p role="note" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">ก่อนบันทึกข้อมูลบัญชี ต้องตั้ง <code>LINE_CONFIG_ENCRYPTION_KEY</code> บนเซิร์ฟเวอร์เพื่อเข้ารหัสข้อมูล</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={testConnection} disabled={checking || loading}>{checking ? <LoaderCircle size={15} className="animate-spin" /> : <ShieldCheck size={15} />}{checking ? "กำลังตรวจ…" : "ตรวจระบบ OCR"}</Button>
          <span className="self-center text-xs text-muted">ทดสอบโหลดโมเดล OCR บนเซิร์ฟเวอร์</span>
        </div>
      </section>

      <section className="card space-y-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="section-title">บัญชีของกิจการ</h2><p className="mt-1 text-xs leading-5 text-muted">ใส่ชื่อบัญชีและเลขบัญชี/พร้อมเพย์ ระบบใช้ข้อมูลนี้หาว่าบัญชีเราอยู่ฝั่งผู้โอนหรือผู้รับ</p></div>
          <Button type="button" variant="secondary" onClick={() => setAccounts((list) => [...list, { id: "", bank: "", holderName: "", identifier: "", business: businesses[0], businessOptions: [businesses[0]], categoriesByBusiness: {} }])}><Plus size={15} /> เพิ่มบัญชี</Button>
        </div>

        {accounts.length === 0 && <p className="rounded-xl border border-dashed p-4 text-xs text-muted">ยังไม่มีบัญชี เพิ่มบัญชีที่ใช้รับหรือจ่ายเงินของกิจการเพื่อให้บอทช่วยแยกทิศทาง</p>}
        {accounts.map((account, index) => <div key={`${account.id || "new"}-${index}`} className="rounded-2xl border bg-secondary/20 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs">ธนาคาร<input required value={account.bank} onChange={(e) => updateAccount(index, { bank: e.target.value })} placeholder="เช่น กสิกรไทย" className={`${inputStyles} mt-1.5`} /></label>
            <label className="block text-xs">ชื่อเจ้าของบัญชี<input required value={account.holderName} onChange={(e) => updateAccount(index, { holderName: e.target.value })} placeholder="ชื่อที่แสดงบนสลิป" className={`${inputStyles} mt-1.5`} /></label>
            <label className="block text-xs">เลขบัญชี / พร้อมเพย์ / ข้อมูลระบุบัญชี
              <input required={!account.id} minLength={4} value={account.identifier} onChange={(e) => updateAccount(index, { identifier: e.target.value })} placeholder={account.identifierPreview ? `บันทึกไว้แล้ว (${account.identifierPreview}) · เว้นว่างเพื่อคงค่าเดิม` : "กรอกเลขบัญชีหรือพร้อมเพย์อย่างน้อย 4 ตัว"} className={`${inputStyles} mt-1.5 font-mono`} />
              <span className="mt-1 block text-[11px] text-muted">กรอกเลขเต็มเพื่อช่วยจับคู่ให้แม่นขึ้น หรือใช้เลขท้าย 4 ตัวได้ แต่ระบบจะให้ความมั่นใจน้อยลง</span>
            </label>
            <fieldset className="space-y-2 sm:col-span-2"><legend className="text-xs">กิจการที่ใช้บัญชีนี้</legend><div className="flex flex-wrap gap-2">{businesses.map((business) => {
              const selected = (account.businessOptions ?? [account.business]).includes(business);
              return <label key={business} className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs ${selected ? "border-foreground bg-secondary" : "bg-surface"}`}><input type="checkbox" checked={selected} onChange={(event) => {
                const current = account.businessOptions ?? [account.business];
                if (!event.target.checked && current.length === 1) return;
                const next = event.target.checked ? [...new Set([...current, business])] : current.filter((value) => value !== business);
                updateAccount(index, { businessOptions: next, business: next[0] ?? "", categoriesByBusiness: Object.fromEntries(Object.entries(account.categoriesByBusiness ?? {}).filter(([name]) => next.includes(name))) });
              }} />{business}</label>;
            })}</div><span className="block text-[11px] text-muted">เลือกได้หลายกิจการถ้าบัญชีนี้ใช้ร่วมกัน บอทจะถามกิจการก่อนลงรายการ</span></fieldset>
            {(account.businessOptions ?? [account.business]).map((business) => business === "หวย"
              ? <p key={business} className="rounded-xl border border-dashed p-3 text-xs leading-5 text-muted">กิจการหวยจะเลือกชื่อลูกค้าในรายการ LINE แทนหมวดหมู่</p>
              : <label key={business} className="block text-xs">หมวดของกิจการ: {business}
                  <input value={(account.categoriesByBusiness?.[business] ?? []).join(", ")} onChange={(e) => updateAccount(index, { categoriesByBusiness: { ...(account.categoriesByBusiness ?? {}), [business]: [...new Set(e.target.value.split(",").map((category) => category.trim()).filter(Boolean))] } })} placeholder="ใส่หมวดคั่นด้วยจุลภาค เช่น ค่าข้าว, ค่าเดินทาง" className={`${inputStyles} mt-1.5`} />
                </label>)}
          </div>
          <div className="mt-3 flex justify-end"><Button type="button" variant="ghost" onClick={() => setAccounts((list) => list.filter((_, i) => i !== index))}><Trash2 size={14} /> ลบบัญชีนี้</Button></div>
        </div>)}

        <div className="rounded-xl bg-secondary/40 p-3 text-xs leading-5 text-muted">ถ้าระบบพบเลขบัญชีของเราในฝั่งผู้รับ จะคาดว่าเป็นรายรับ; ถ้าพบในฝั่งผู้โอน จะคาดว่าเป็นรายจ่าย ถ้าภาพหรือข้อมูลไม่ชัด บอทจะถามก่อน และทุกรายการจากสลิปต้องยืนยันก่อนบันทึก</div>
        <div className="flex flex-wrap items-center gap-3 border-t pt-4"><Button type="submit" size="md" disabled={saving || loading || !settings?.encryptionKeyConfigured}>{saving ? <LoaderCircle size={15} className="animate-spin" /> : null}บันทึกการตั้งค่า</Button>{settings?.updatedAt && <span className="text-[11px] text-muted">แก้ไขล่าสุด {new Date(settings.updatedAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}{settings.updatedBy ? ` โดย ${settings.updatedBy}` : ""}</span>}</div>
        {notice && <p role="status" className="flex items-center gap-2 text-xs text-emerald-700"><CircleCheck size={15} />{notice}</p>}
        {error && <p role="alert" className="flex items-center gap-2 text-xs text-red-700"><CircleAlert size={15} />{error}</p>}
      </section>
    </form>
  </>;
}
