"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Link2, LoaderCircle, MessageCircle, RefreshCw, Unlink } from "lucide-react";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/overlays";
import { PageTitle } from "./page-title";

type LinkStatus = { linked: boolean; userName: string; lineUserPreview: string | null; linkedAt: string | null };
type CodeState = { code: string; expiresAt: string } | null;

export function LineAccountLinkPage() {
  const [status, setStatus] = useState<LinkStatus | null>(null);
  const [code, setCode] = useState<CodeState>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try { setStatus(await api<LinkStatus>("/api/line/link")); }
    catch (cause) { setError((cause as Error).message); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  async function createCode() {
    setWorking(true);
    setMessage("");
    setError("");
    try {
      setCode(await api<NonNullable<CodeState>>("/api/line/link", "POST", { action: "create-code" }));
    } catch (cause) { setError((cause as Error).message); }
    finally { setWorking(false); }
  }

  async function unlink() {
    setWorking(true);
    setError("");
    try {
      await api("/api/line/link", "DELETE");
      setStatus({ linked: false, userName: status?.userName ?? "", lineUserPreview: null, linkedAt: null });
      setCode(null);
      setMessage("ยกเลิกการผูก LINE แล้ว");
      setConfirmUnlink(false);
    } catch (cause) { setError((cause as Error).message); }
    finally { setWorking(false); }
  }

  async function copyCode() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(`ผูก ${code.code}`);
      setMessage("คัดลอกข้อความผูกบัญชีแล้ว");
    } catch { setError("คัดลอกไม่สำเร็จ กรุณาคัดลอกโค้ดเอง"); }
  }

  return (
    <>
      <PageTitle title="ผูกผู้ใช้กับ LINE" description="เชื่อม LINE ของผู้บันทึกกับบัญชี MoneyFlow เพื่อเก็บชื่อผู้บันทึก โดยรายการยังลงบัญชีรวมเดิม" action={
        <Link href="/settings" className="inline-flex h-10 items-center gap-2 rounded-full border bg-surface px-4 text-xs font-medium transition-colors hover:bg-secondary"><ArrowLeft size={15} /> ตั้งค่าระบบ</Link>
      } />

      <section className="card max-w-2xl space-y-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-secondary"><Link2 size={19} /></span>
          <div className="min-w-0 flex-1"><h2 className="section-title">เชื่อมบัญชีผู้บันทึก</h2><p className="mt-1 text-xs leading-5 text-muted">แต่ละคนผูก LINE ของตัวเองได้ รายรับรายจ่ายทุกคนจะยังบันทึกในสมุดรวมเดียวกัน</p></div>
        </div>

        {loading ? <p role="status" className="text-xs text-muted">กำลังตรวจสถานะ…</p> : status?.linked ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-emerald-800"><Check size={17} />ผูก LINE แล้ว</p>
            <p className="mt-2 text-xs text-emerald-800">บัญชี MoneyFlow: {status.userName}</p>
            {status.lineUserPreview && <p className="mt-1 font-mono text-[11px] text-emerald-700">LINE ID: {status.lineUserPreview}</p>}
            {status.linkedAt && <p className="mt-1 text-[11px] text-emerald-700">ผูกเมื่อ {new Date(status.linkedAt).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</p>}
          </div>
        ) : (
          <div className="rounded-2xl border bg-secondary/40 p-4">
            <p className="text-sm font-medium">ยังไม่ได้ผูก LINE</p>
            <p className="mt-1 text-xs leading-5 text-muted">สร้างรหัสชั่วคราว แล้วส่งข้อความ “ผูก รหัส” ไปที่ LINE OA ของบอท รหัสใช้ได้ 10 นาทีและใช้ได้ครั้งเดียว</p>
          </div>
        )}

        {code && <div className="rounded-2xl border bg-surface p-4">
          <p className="text-xs text-muted">ส่งข้อความนี้ในแชต LINE OA</p>
          <div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 break-all rounded-xl bg-secondary px-3 py-3 font-mono text-sm">ผูก {code.code}</code><Button variant="secondary" onClick={copyCode} aria-label="คัดลอกคำสั่งผูกบัญชี"><Copy size={15} /></Button></div>
          <p className="mt-2 text-[11px] text-muted">หมดอายุ {new Date(code.expiresAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}</p>
          <Button variant="ghost" className="mt-2" onClick={() => void load()}><RefreshCw size={14} />ตรวจว่าผูกสำเร็จหรือยัง</Button>
        </div>}

        <div className="flex flex-wrap gap-2">
          {!status?.linked && <Button size="md" onClick={createCode} disabled={working || loading}>{working ? <LoaderCircle size={15} className="animate-spin" /> : <MessageCircle size={15} />}{code ? "สร้างรหัสใหม่" : "สร้างรหัสผูก LINE"}</Button>}
          {status?.linked && <Button variant="secondary" size="md" onClick={() => setConfirmUnlink(true)} disabled={working}><Unlink size={15} />ยกเลิกการผูก</Button>}
        </div>

        {message && <p role="status" className="text-xs text-emerald-700">{message}</p>}
        {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      </section>

      <ConfirmDialog open={confirmUnlink} onOpenChange={setConfirmUnlink} title="ยกเลิกการผูก LINE?" description="หลังยกเลิก LINE นี้จะส่งรายการในชื่อบัญชีนี้ไม่ได้ จนกว่าจะผูกใหม่" confirmLabel="ยกเลิกการผูก" onConfirm={() => void unlink()} />
    </>
  );
}
