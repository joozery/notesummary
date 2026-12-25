"use client";
import { useEffect, useState } from "react";
import { CircleDollarSign } from "lucide-react";
import { api } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { inputStyles } from "@/components/ui/controls";

type Status = { user: unknown; needsSetup?: boolean; needsCode?: boolean };

export function LoginForm() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Status>("/api/auth/me").then((s) => (s.user ? location.replace("/") : setStatus(s)), (e) => setError(e.message));
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await api(status?.needsSetup ? "/api/auth/setup" : "/api/auth/login", "POST", values);
      location.replace("/");
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  }

  const setup = status?.needsSetup;
  const field = (name: string, label: string, type = "text", autoComplete = "off") => (
    <label className="block text-xs">{label}<input name={name} type={type} autoComplete={autoComplete} autoCapitalize="none" required className={`${inputStyles} mt-1.5 h-11`} /></label>
  );

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="card w-full max-w-sm p-6 sm:p-8">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary"><CircleDollarSign size={22} /></span>
        <h1 className="mt-4 text-[26px] font-medium">{setup ? "สร้างบัญชีผู้ดูแล" : "เข้าสู่ระบบ"}</h1>
        <p className="mt-1 text-muted">{setup ? "บัญชีแรกของระบบ MoneyFlow" : "MoneyFlow จัดการการเงินและเงินกู้"}</p>
        {status && (
          <form onSubmit={submit} className="mt-6 space-y-3">
            {setup && field("name", "ชื่อที่แสดง", "text", "name")}
            {field("username", "ชื่อผู้ใช้", "text", "username")}
            {field("password", setup ? "รหัสผ่าน (อย่างน้อย 8 ตัว)" : "รหัสผ่าน", "password", setup ? "new-password" : "current-password")}
            {status.needsCode && field("code", "รหัสติดตั้ง (SETUP_CODE)", "password")}
            <Button type="submit" size="md" className="w-full" disabled={busy}>{busy ? "กำลังตรวจสอบ..." : setup ? "สร้างบัญชี" : "เข้าสู่ระบบ"}</Button>
          </form>
        )}
        <p role="alert" className="mt-3 text-xs">{error}</p>
        {!status && !error && <p role="status" className="text-muted">กำลังโหลด...</p>}
      </div>
    </main>
  );
}
