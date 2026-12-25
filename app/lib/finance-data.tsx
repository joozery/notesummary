"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type LoanStatus = "ACTIVE" | "DUE_SOON" | "OVERDUE" | "PAID";
export type Loan = { id: string; customer: string; phone: string; principal: number; interestRate: number; installments: number; paid: number; dueDate: string; cycle: string; status: LoanStatus; responsible: string };
export type Transaction = { id: string; date: string; type: "INCOME" | "EXPENSE" | "TRANSFER"; business: string; category: string; amount: number; account: string; note: string };
const seedLoans: Loan[] = [
 { id:"LN-24018", customer:"Sarah Mitchell", phone:"081-555-0182", principal:12500, interestRate:12.5, installments:12, paid:3250, dueDate:"2025-06-14", cycle:"รายเดือน", status:"ACTIVE", responsible:"Alex Morgan" },
 { id:"LN-24017", customer:"Michael Chen", phone:"081-555-0134", principal:8200, interestRate:10, installments:10, paid:1640, dueDate:"2025-06-15", cycle:"รายเดือน", status:"ACTIVE", responsible:"Alex Morgan" },
 { id:"LN-24013", customer:"Priya Sharma", phone:"081-555-0119", principal:24000, interestRate:14, installments:12, paid:0, dueDate:"2025-06-18", cycle:"ทุก 15 วัน", status:"DUE_SOON", responsible:"Narin" },
 { id:"LN-24008", customer:"David Wilson", phone:"081-555-0148", principal:5500, interestRate:15, installments:6, paid:3300, dueDate:"2025-06-09", cycle:"รายสัปดาห์", status:"OVERDUE", responsible:"Alex Morgan" }
];
const seedTransactions: Transaction[] = [{id:"TX-001",date:"2025-06-12",type:"INCOME",business:"เงินกู้",category:"รับชำระเงินกู้",amount:1250,account:"บัญชีธนาคารหลัก",note:"งวดที่ 3 Sarah Mitchell"},{id:"TX-002",date:"2025-06-11",type:"EXPENSE",business:"ร้านยาง",category:"ค่าสินค้า",amount:8200,account:"เงินสดหน้าร้าน",note:"สั่งซื้อยางรถยนต์"}];
type Context = { loans: Loan[]; transactions: Transaction[]; addLoan: (loan: Omit<Loan,"id"|"paid">) => void; updateLoan: (id:string, patch:Partial<Loan>) => void; removeLoan:(id:string)=>void; addTransaction:(tx:Omit<Transaction,"id">)=>void };
const FinanceContext = createContext<Context | null>(null);
export function FinanceProvider({children}:{children:React.ReactNode}) { const [loans,setLoans]=useState<Loan[]>(seedLoans); const [transactions,setTransactions]=useState<Transaction[]>(seedTransactions); const [ready,setReady]=useState(false);
 useEffect(()=>{try{const l=localStorage.getItem("moneyflow.loans");const t=localStorage.getItem("moneyflow.transactions");if(l)setLoans(JSON.parse(l));if(t)setTransactions(JSON.parse(t));}finally{setReady(true);}},[]);
 useEffect(()=>{if(ready)localStorage.setItem("moneyflow.loans",JSON.stringify(loans));},[loans,ready]); useEffect(()=>{if(ready)localStorage.setItem("moneyflow.transactions",JSON.stringify(transactions));},[transactions,ready]);
 const value=useMemo(()=>({loans,transactions,addLoan:(loan:Omit<Loan,"id"|"paid">)=>setLoans(v=>[{...loan,id:`LN-${Date.now().toString().slice(-5)}`,paid:0},...v]),updateLoan:(id:string,patch:Partial<Loan>)=>setLoans(v=>v.map(x=>x.id===id?{...x,...patch}:x)),removeLoan:(id:string)=>setLoans(v=>v.filter(x=>x.id!==id)),addTransaction:(tx:Omit<Transaction,"id">)=>setTransactions(v=>[{...tx,id:`TX-${Date.now()}`},...v])}),[loans,transactions]); return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>; }
export function useFinance(){const ctx=useContext(FinanceContext);if(!ctx)throw new Error("useFinance must be used inside FinanceProvider");return ctx;}
