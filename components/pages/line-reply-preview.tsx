"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowLeftRight, Check, CircleCheck, Pencil, RotateCcw, Store, Tag, X } from "lucide-react";
import { businesses } from "@/lib/finance";
import { Button } from "@/components/ui/button";
import { inputStyles } from "@/components/ui/controls";
import { PageTitle } from "./page-title";

type View = "summary" | "businesses" | "categories" | "customers" | "amount" | "result";
type Kind = "รายจ่าย" | "รายรับ";

const sampleCategories: Record<string, string[]> = {
  เงินกู้: ["ปล่อยกู้", "รับชำระ"],
  ร้านยาง: ["ค่ายาง", "ค่าแรง"],
  จำนำรถ: ["รับจำนำ", "ไถ่ถอน"],
  คอนโด: ["ค่าเช่า", "ค่าส่วนกลาง"],
  ร้านเช่าชุด: ["ค่าเช่าชุด", "ค่าซัก"],
  ส่วนตัว: ["ค่าข้าว", "เดินทาง"],
};

export function LineReplyPreviewPage() {
  const [view, setView] = useState<View>("summary");
  const [kind, setKind] = useState<Kind>("รายจ่าย");
  const [business, setBusiness] = useState("ส่วนตัว");
  const [category, setCategory] = useState("ค่าข้าว");
  const [customerName, setCustomerName] = useState("");
  const [customerNames, setCustomerNames] = useState<string[]>([]);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [categoriesByBusiness, setCategoriesByBusiness] = useState(sampleCategories);
  const [newCategory, setNewCategory] = useState("");
  const [amount, setAmount] = useState("200");
  const [amountDraft, setAmountDraft] = useState("200");
  const [result, setResult] = useState("");

  function reset() {
    setView("summary");
    setKind("รายจ่าย");
    setBusiness("ส่วนตัว");
    setCategory("ค่าข้าว");
    setCustomerName("");
    setCustomerNames([]);
    setNewCustomerName("");
    setCategoriesByBusiness(sampleCategories);
    setNewCategory("");
    setAmount("200");
    setAmountDraft("200");
    setResult("");
  }

  return <>
    <PageTitle title="ตัวอย่างข้อความตอบกลับ LINE" description="ดูตัวอย่างการ์ดสรุปและปุ่มตอบกลับก่อนนำรูปแบบไปใช้กับบอทจริง" action={
      <Link href="/settings" className="inline-flex h-10 items-center gap-2 rounded-full border bg-surface px-4 text-xs font-medium transition-colors hover:bg-secondary"><ArrowLeft size={15} /> ตั้งค่าระบบ</Link>
    } />

    <div className="grid max-w-5xl items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="overflow-hidden rounded-[28px] border border-[#557dcd]/30 bg-[#93b4ff] shadow-sm">
        <header className="flex h-[66px] items-center gap-3 bg-[#527bc7] px-4 text-white shadow-sm sm:px-6">
          <ArrowLeft size={25} />
          <span className="flex size-11 items-center justify-center rounded-full border-2 border-white/80 bg-[#fff4ca] text-[27px]">🐥</span>
          <div className="min-w-0"><p className="truncate text-xl font-bold sm:text-2xl">Money Flow</p><p className="text-[10px] text-white/75">ตัวอย่างแชต LINE</p></div>
          <span className="ml-auto rounded-full bg-white/15 px-2.5 py-1 text-[10px] text-white">PREVIEW</span>
        </header>

        <div className="relative min-h-[650px] overflow-hidden bg-[linear-gradient(145deg,#a7c5ff_0%,#89aafa_55%,#9bbaff_100%)] px-3 pb-5 pt-4 sm:px-5">
          <span className="pointer-events-none absolute left-[39%] top-7 text-5xl opacity-30">☁️</span>
          <span className="pointer-events-none absolute right-2 top-[31%] text-5xl opacity-30">☁️</span>
          <span className="pointer-events-none absolute -left-3 bottom-[25%] text-5xl opacity-30">☁️</span>
          <span className="pointer-events-none absolute right-0 bottom-[12%] text-5xl opacity-30">☁️</span>

          <div className="relative z-10 mx-auto max-w-[520px]">
            <div className="mb-4 flex justify-end">
              <div className="rounded-[22px] rounded-tr-md bg-[#b4ff8d] px-4 py-2.5 text-base font-bold text-[#51320d] shadow-sm sm:text-xl">{business === "หวย" ? "หวย" : category} {amount}</div>
            </div>

            <div className="mb-2 flex items-center gap-2.5 pl-1 text-white">
              <span className="flex size-[48px] shrink-0 items-center justify-center rounded-full border-[3px] border-white/80 bg-[#fff1bd] text-[32px] shadow-sm">🐥</span>
              <span className="text-base font-bold drop-shadow-sm sm:text-xl">Money Flow</span>
            </div>

            <div className="rounded-[36px] border-[6px] border-white bg-white p-1.5 shadow-[0_8px_25px_rgba(65,87,142,.16)] sm:p-2">
              {view === "summary" ? <>
                <div className="relative h-[135px] overflow-hidden rounded-[22px] bg-[#fff1b7] sm:h-[150px]">
                  <img src="/images/money-flow-chick-banner.png" alt="ลูกเจี๊ยบกอดเหรียญบนพื้นหลังสีครีม" className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-y-0 left-0 flex w-[58%] flex-col justify-center pl-4 sm:pl-8">
                    <div className="text-[26px] font-black leading-[.9] tracking-tight text-[#51220b] sm:text-[32px]">Money<br />Flow</div>
                    <div className="mt-1.5 inline-flex w-fit rounded-full bg-[#fff5d7]/90 px-2.5 py-1 text-[11px] font-bold text-[#673512] sm:text-[13px]">ตรวจสอบก่อนบันทึก</div>
                  </div>
                </div>

                <div className="px-2 pb-2 pt-3 sm:px-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className={`rounded-full px-3 py-1 text-sm font-bold text-white sm:text-base ${kind === "รายรับ" ? "bg-[#54bd75]" : "bg-[#fa7462]"}`}>{kind}</span>
                    <span className="text-xs font-semibold text-[#737373] sm:text-sm">28 ธ.ค. 2026 · 05:08</span>
                  </div>

                  <div className="flex min-h-[80px] items-center gap-2 border-b-[3px] border-dotted border-[#dfc5b4] py-2 sm:min-h-[88px]">
                    <span className="text-[42px] leading-none sm:text-[48px]">{business === "หวย" ? "👤" : "🍚"}</span>
                    <span className="min-w-0 flex-1 truncate text-[24px] font-extrabold text-[#57290f] sm:text-[30px]">{business === "หวย" ? customerName || "ระบุชื่อลูกค้า" : category}</span>
                    <span className="shrink-0 text-[29px] font-black text-[#57290f] sm:text-[36px]">฿{Number(amount || 0).toLocaleString("th-TH")}</span>
                  </div>

                  <div className="mb-2 divide-y divide-[#dfc5b4] text-xs text-[#4a3a31] sm:text-sm">
                    <div className="grid grid-cols-[34%_1fr] py-1.5"><span className="font-bold text-[#57290f]">กิจการ</span><span>{business}</span></div>
                    <div className="grid grid-cols-[34%_1fr] py-1.5"><span className="font-bold text-[#57290f]">บัญชี</span><span>บัญชีธนาคารหลัก</span></div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => { setResult("บันทึกรายการแล้ว"); setView("result"); }} className="col-span-2 flex min-h-[50px] items-center justify-center gap-2 rounded-[24px] bg-[#ffdc43] px-3 py-2 text-base font-extrabold text-[#663509] shadow-[inset_0_-3px_0_rgba(198,129,0,.12)] transition hover:bg-[#ffcf27] sm:min-h-[56px] sm:text-xl"><Check size={21} strokeWidth={4} /> ยืนยันและบันทึก</button>
                    <button onClick={() => setView(business === "หวย" ? "customers" : "categories")} className="flex min-h-[46px] items-center justify-center gap-1 rounded-[20px] bg-[#fff3ce] px-1.5 py-2 text-xs font-bold text-[#663509] hover:bg-[#ffebaf] sm:text-sm"><Tag size={18} className="shrink-0 text-[#cf5570]" /> {business === "หวย" ? "เปลี่ยนชื่อลูกค้า" : "เปลี่ยนหมวด"}</button>
                    <button onClick={() => setKind((current) => current === "รายจ่าย" ? "รายรับ" : "รายจ่าย")} className="flex min-h-[46px] items-center justify-center gap-1 rounded-[20px] bg-[#fff3ce] px-1.5 py-2 text-xs font-bold text-[#663509] hover:bg-[#ffebaf] sm:text-sm"><ArrowLeftRight size={18} className="shrink-0 text-[#568c50]" /> เปลี่ยนเป็น{kind === "รายจ่าย" ? "รายรับ" : "รายจ่าย"}</button>
                    <button onClick={() => setView("businesses")} className="flex min-h-[46px] items-center justify-center gap-1 rounded-[20px] bg-[#fff3ce] px-1.5 py-2 text-xs font-bold text-[#663509] hover:bg-[#ffebaf] sm:text-sm"><Store size={18} className="shrink-0 text-[#c36c4c]" /> เปลี่ยนกิจการ</button>
                    <button onClick={() => { setAmountDraft(amount); setView("amount"); }} className="flex min-h-[46px] items-center justify-center gap-1 rounded-[20px] bg-[#fff3ce] px-1.5 py-2 text-xs font-bold text-[#663509] hover:bg-[#ffebaf] sm:text-sm"><Pencil size={18} className="shrink-0 text-[#dd9c26]" /> แก้ยอด</button>
                    <button onClick={() => { setResult("ยกเลิกรายการแล้ว"); setView("result"); }} className="col-span-2 flex min-h-[50px] items-center justify-center gap-2 rounded-[24px] bg-[#ffcbd0] px-3 py-2 text-base font-extrabold text-[#bf2929] hover:bg-[#ffb9c0] sm:min-h-[56px] sm:text-xl"><X size={21} strokeWidth={4} /> ยกเลิก</button>
                  </div>
                </div>
              </> : <div className="min-h-[475px] rounded-[28px] bg-[#fffaf0] p-5 sm:p-7">
                {view === "businesses" ? <>
                  <h3 className="text-xl font-extrabold text-[#57290f]">เลือกกิจการ</h3><p className="mb-4 mt-1 text-sm text-[#76685c]">รายการนี้จะลงกิจการหรือส่วนไหน?</p>
                  <div className="grid grid-cols-2 gap-2">{businesses.map((option) => <button key={option} onClick={() => { setBusiness(option); if (option === "หวย") { setCategory(""); setCustomerName(""); setView("customers"); } else { setCategory(categoriesByBusiness[option]?.[0] ?? "ทั่วไป"); setCustomerName(""); setView("summary"); } }} className="rounded-2xl border border-[#ead9b6] bg-white px-3 py-3 text-sm font-semibold text-[#663509] hover:bg-[#fff3ce]">{option}</button>)}</div>
                </> : view === "categories" ? <>
                  <h3 className="text-xl font-extrabold text-[#57290f]">เลือกหมวด</h3><p className="mb-4 mt-1 text-sm text-[#76685c]">หมวดของกิจการ {business}</p>
                  <div className="grid grid-cols-2 gap-2">{(categoriesByBusiness[business] ?? ["รายรับอื่น", "รายจ่ายอื่น"]).map((option) => <button key={option} onClick={() => { setCategory(option); setView("summary"); }} className="rounded-2xl border border-[#ead9b6] bg-white px-3 py-3 text-sm font-semibold text-[#663509] hover:bg-[#fff3ce]">{option}</button>)}</div>
                  <div className="mt-5 border-t border-[#ead9b6] pt-4"><label className="block text-xs font-medium text-[#76685c]">เพิ่มหมวดใหม่ในกิจการนี้<input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="พิมพ์ชื่อหมวด" className={`${inputStyles} mt-1.5`} /></label><Button size="sm" variant="secondary" className="mt-2 w-full" disabled={!newCategory.trim()} onClick={() => { const value = newCategory.trim(); setCategoriesByBusiness((current) => ({ ...current, [business]: [...new Set([...(current[business] ?? []), value])] })); setCategory(value); setNewCategory(""); setView("summary"); }}>เพิ่มหมวดนี้</Button></div>
                </> : view === "customers" ? <>
                  <h3 className="text-xl font-extrabold text-[#57290f]">เลือกลูกค้า</h3>
                  <p className="mb-4 mt-1 text-sm text-[#76685c]">กิจการหวยใช้ชื่อลูกค้าแทนหมวดหมู่</p>
                  {customerNames.length ? <div className="grid grid-cols-2 gap-2">{customerNames.map((name) => <button key={name} onClick={() => { setCustomerName(name); setView("summary"); }} className="rounded-2xl border border-[#ead9b6] bg-white px-3 py-3 text-sm font-semibold text-[#663509] hover:bg-[#fff3ce]">{name}</button>)}</div> : <p className="rounded-xl bg-[#fff3ce] p-3 text-xs text-[#76685c]">ยังไม่มีชื่อลูกค้าที่เคยใช้ โปรดระบุชื่อใหม่</p>}
                  {customerNames.length > 0 && <button onClick={() => setNewCustomerName("")} className="mt-2 w-full rounded-2xl border border-[#ead9b6] bg-white px-3 py-3 text-sm font-semibold text-[#663509] hover:bg-[#fff3ce]">อื่นๆ โปรดระบุเอง</button>}
                  <label className="mt-4 block text-xs font-medium text-[#76685c]">ระบุชื่อลูกค้าใหม่<input value={newCustomerName} onChange={(event) => setNewCustomerName(event.target.value)} placeholder="พิมพ์ชื่อลูกค้า" className={`${inputStyles} mt-1.5`} /></label>
                  <Button size="sm" variant="secondary" className="mt-2 w-full" disabled={!newCustomerName.trim()} onClick={() => { const name = newCustomerName.trim(); setCustomerNames((current) => [...new Set([...current, name])]); setCustomerName(name); setNewCustomerName(""); setView("summary"); }}>ใช้ชื่อนี้</Button>
                </> : view === "amount" ? <>
                  <h3 className="text-xl font-extrabold text-[#57290f]">แก้ยอดรายการ</h3><label className="mt-4 block text-sm text-[#76685c]">จำนวนเงิน (บาท)<input inputMode="decimal" value={amountDraft} onChange={(event) => setAmountDraft(event.target.value)} className={`${inputStyles} mt-1.5`} /></label>
                  <div className="mt-4 flex gap-2"><Button size="sm" onClick={() => { if (Number(amountDraft) > 0) { setAmount(amountDraft); setView("summary"); } }}>ใช้ยอดนี้</Button><Button size="sm" variant="ghost" onClick={() => setView("summary")}>กลับ</Button></div>
                </> : <><div className="flex size-12 items-center justify-center rounded-full bg-[#ffdc43] text-[#663509]"><Check size={25} /></div><h3 className="mt-3 text-xl font-extrabold text-[#57290f]">{result}</h3><p className="mt-1 text-sm leading-6 text-[#76685c]">นี่เป็นการทดลองบนหน้านี้เท่านั้น ยังไม่มีการส่งข้อความหรือบันทึกรายการจริง</p><Button size="sm" variant="secondary" className="mt-4" onClick={reset}><RotateCcw size={14} /> ลองใหม่</Button></>}
                {view !== "result" && <button onClick={() => setView("summary")} className="mt-5 text-sm font-semibold text-[#9a6b2d] underline underline-offset-4">กลับไปดูการ์ด</button>}
              </div>}
              <p className="pb-1 pr-3 pt-1 text-right text-[10px] text-[#817f83]">05:08</p>
            </div>
          </div>
        </div>
      </section>

      <aside className="space-y-3">
        <section className="card space-y-3">
          <h2 className="section-title">หน้าตัวอย่าง</h2>
          <p className="text-xs leading-5 text-muted">กดปุ่มบนการ์ดเพื่อทดลองเลือกกิจการ หมวดหรือชื่อลูกค้า และแก้ยอด การกดที่นี่ไม่เรียก LINE API และไม่บันทึกข้อมูลจริง</p>
          <div className="rounded-xl border bg-secondary/30 p-3 text-xs leading-5"><p className="font-medium">ลำดับที่แสดง</p><ol className="mt-2 list-inside list-decimal space-y-1 text-muted"><li>การ์ดสรุปรายการพร้อมตรวจสอบ</li><li>ธุรกิจทั่วไปเลือกหมวด ส่วนหวยเลือกชื่อลูกค้า</li><li>เปลี่ยนกิจการ แก้ประเภทหรือยอดได้</li><li>ยืนยันหรือยกเลิก</li></ol></div>
          <Button variant="secondary" size="sm" className="w-full" onClick={reset}><RotateCcw size={14} /> เริ่มตัวอย่างใหม่</Button>
        </section>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-5 text-amber-900"><CircleCheck size={14} className="mr-1 inline" />หน้านี้เป็นตัวอย่างแยก ยังไม่เปลี่ยนคำตอบของบอท LINE จริง</div>
      </aside>
    </div>
  </>;
}
