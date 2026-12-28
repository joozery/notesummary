export type LoanStatus = "ACTIVE" | "DUE_SOON" | "OVERDUE" | "PAID";
export type Loan = { id: string; customer: string; phone: string; principal: number; interestRate: number; installments: number; paid: number; dueDate: string; cycle: string; status: LoanStatus; responsible: string };
export type TxType = "INCOME" | "EXPENSE" | "TRANSFER";
export type Transaction = { id: string; date: string; time?: string; type: TxType; business: string; category: string; customerName?: string; amount: number; account: string; note: string; recordedBy?: string; source?: "WEB" | "LINE" };
export type Customer = { id: string; name: string; email: string; phone: string };
export type Schedule = { id: string; customer: string; amount: number; dueDate: string };
export type ModuleRecord = { id: string; module: string; name: string; amount: number; date: string; note: string };

export const businesses = ["เงินกู้", "ร้านยาง", "จำนำรถ", "คอนโด", "ร้านเช่าชุด", "หวย", "ส่วนตัว"] as const;
export const accounts = ["บัญชีธนาคารหลัก", "เงินสดหน้าร้าน"] as const;
export const cycles = ["รายวัน", "รายสัปดาห์", "ทุก 15 วัน", "รายเดือน", "กำหนดเอง"] as const;
export const txTypeText: Record<TxType, string> = { INCOME: "รายรับ", EXPENSE: "รายจ่าย", TRANSFER: "โอนเงิน" };
export const loanStatusText: Record<LoanStatus, string> = { ACTIVE: "กำลังผ่อน", DUE_SOON: "ใกล้ครบกำหนด", OVERDUE: "เกินกำหนด", PAID: "ชำระครบแล้ว" };

/** Local calendar date as YYYY-MM-DD (toISOString would shift the day in Thailand before 07:00). */
export function isoDate(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

export const outstandingOf = (loan: Loan) => Math.max(loan.principal - loan.paid, 0);
export const installmentOf = (loan: Loan) => Math.min(Math.ceil(loan.principal / Math.max(loan.installments, 1)), outstandingOf(loan));

export function statusOf(loan: Loan, today = isoDate()): LoanStatus {
  if (outstandingOf(loan) === 0) return "PAID";
  if (loan.dueDate < today) return "OVERDUE";
  return loan.dueDate <= addDays(today, 7) ? "DUE_SOON" : "ACTIVE";
}

export function nextDueDate(loan: Loan) {
  if (loan.cycle === "รายวัน") return addDays(loan.dueDate, 1);
  if (loan.cycle === "รายสัปดาห์") return addDays(loan.dueDate, 7);
  if (loan.cycle === "ทุก 15 วัน") return addDays(loan.dueDate, 15);
  if (loan.cycle === "รายเดือน") {
    const [y, m, d] = loan.dueDate.split("-").map(Number);
    const lastDay = new Date(y, m + 1, 0).getDate();
    return isoDate(new Date(y, m, Math.min(d, lastDay)));
  }
  return loan.dueDate; // Custom cycles keep their date until edited.
}

export const sumType = (rows: Transaction[], type: TxType) => rows.reduce((sum, r) => (r.type === type ? sum + r.amount : sum), 0);

export type FinanceData = { loans: Loan[]; transactions: Transaction[]; customers: Customer[]; schedules: Schedule[]; records: ModuleRecord[] };
