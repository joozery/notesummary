import { requireUser } from "@/lib/server/auth";
import { installmentOf, isoDate, nextDueDate, outstandingOf, type Loan } from "@/lib/finance";
import { handle, newId, requireJson } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { BadRequest, parse } from "@/lib/server/schema";

export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireUser();
    requireJson(request);
    const { id } = await params;
    // The browser sends its local date so a UTC server does not record yesterday.
    const today = (await request.json().catch(() => null))?.date ?? isoDate();
    const db = await getDb();
    const loans = db.collection<Loan & { _id: string }>("loans");
    const loan = await loans.findOne({ _id: id });
    if (!loan || outstandingOf(loan) === 0) throw new BadRequest("ไม่พบยอดที่ต้องชำระ");
    const amount = installmentOf(loan);
    const income = parse("transactions", { date: today, type: "INCOME", business: "เงินกู้", category: "รับชำระเงินกู้", account: "บัญชีธนาคารหลัก", amount, note: `${loan.customer} (${id})` });
    // Matching on the old "paid" stops a double click from recording one installment twice.
    const change = { paid: loan.paid + amount, dueDate: nextDueDate(loan) };
    const updated = await loans.updateOne({ _id: id, paid: loan.paid }, { $set: change });
    const txId = newId("TX");
    if (!updated.modifiedCount) throw new BadRequest("สัญญาถูกแก้ไขแล้ว กรุณาลองใหม่");
    try {
      await db.collection<{ _id: string }>("transactions").insertOne({ ...income, _id: txId, createdAt: new Date() } as { _id: string });
    } catch (error) {
      await loans.updateOne({ _id: id }, { $set: { paid: loan.paid, dueDate: loan.dueDate } });
      throw error;
    }
    const { _id: _, ...rest } = loan;
    return { loan: { ...rest, ...change, id }, transaction: { ...income, id: txId } };
  });
}
