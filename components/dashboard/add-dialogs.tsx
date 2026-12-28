"use client";
import { accounts, businesses, cycles, isoDate, type TxType } from "@/lib/finance";
import { useData } from "@/components/layout/data-provider";
import { RecordDialog } from "./record-dialog";

export function AddTransaction({ business = "ส่วนตัว", renderTrigger }: { business?: string; renderTrigger?: (open: () => void) => React.ReactNode }) {
  const { add, transactions } = useData();
  const otherCustomer = "__OTHER_LOTTERY_CUSTOMER__";
  const lotteryNames = [...new Set(transactions.filter((transaction) => transaction.business === "หวย" && transaction.customerName?.trim()).map((transaction) => transaction.customerName!.trim()))].sort((a, b) => a.localeCompare(b, "th"));
  const lotteryNameOptions = [...lotteryNames, [otherCustomer, "อื่นๆ โปรดระบุเอง"] as const];
  return (
    <RecordDialog renderTrigger={renderTrigger} trigger="เพิ่มรายการ" title="เพิ่มรายการเงิน" description="บันทึกรายรับ รายจ่าย หรือการโอนเงิน"
      inputs={[
        { name: "date", label: "วันที่", type: "date", value: () => isoDate() },
        { name: "time", label: "เวลา", type: "time", value: () => { const now = new Date(); return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`; } },
        { name: "type", label: "ประเภท", options: [["INCOME", "รายรับ"], ["EXPENSE", "รายจ่าย"], ["TRANSFER", "โอนเงิน"]] },
        { name: "business", label: "กิจการ", options: businesses, value: business },
        { name: "category", label: "หมวดหมู่", showWhen: { name: "business", value: "หวย", not: true } },
        { name: "customerName", label: "ชื่อลูกค้า", options: lotteryNameOptions, value: lotteryNames[0] ?? otherCustomer, showWhen: { name: "business", value: "หวย" } },
        { name: "customerNameOther", label: "ระบุชื่อลูกค้าใหม่", showWhen: [{ name: "business", value: "หวย" }, { name: "customerName", value: otherCustomer }], requiredWhen: { name: "customerName", value: otherCustomer } },
        { name: "amount", label: "จำนวนเงิน (บาท)", type: "number", min: 0, step: "0.01" },
        { name: "account", label: "บัญชีรับ/จ่าย", options: accounts },
        { name: "note", label: "รายละเอียด" },
      ]}
      onSubmit={(v) => add("transactions", { date: v.date, time: v.time, type: v.type as TxType, business: v.business, category: v.business === "หวย" ? "" : v.category, ...(v.business === "หวย" ? { customerName: v.customerName === otherCustomer ? v.customerNameOther : v.customerName } : {}), amount: Number(v.amount), account: v.account, note: v.note })}
    />
  );
}

export function AddLoan() {
  const { add, customers, user } = useData();
  return (
    <RecordDialog trigger="เพิ่มสัญญาเงินกู้" title="เพิ่มสัญญาเงินกู้" description="ระบบจะติดตามวันครบกำหนดของแต่ละงวด"
      inputs={[
        { name: "customer", label: "ชื่อลูกหนี้" },
        { name: "phone", label: "เบอร์โทรศัพท์", type: "tel" },
        { name: "principal", label: "เงินต้น (บาท)", type: "number", min: 1 },
        { name: "interestRate", label: "ดอกเบี้ยต่อปี (%)", type: "number", min: 0, step: "0.01" },
        { name: "installments", label: "จำนวนงวด", type: "number", min: 1, step: "1" },
        { name: "cycle", label: "รอบชำระ", options: cycles, value: "รายเดือน" },
        { name: "dueDate", label: "วันครบกำหนดงวดแรก", type: "date" },
        { name: "responsible", label: "ผู้รับผิดชอบ", value: user.name },
      ]}
      onSubmit={(v) => {
        add("loans", { customer: v.customer, phone: v.phone, principal: Number(v.principal), interestRate: Number(v.interestRate), installments: Number(v.installments), paid: 0, dueDate: v.dueDate, cycle: v.cycle, status: "ACTIVE", responsible: v.responsible });
        if (!customers.some((c) => c.name === v.customer)) add("customers", { name: v.customer, phone: v.phone, email: "" });
      }}
    />
  );
}
