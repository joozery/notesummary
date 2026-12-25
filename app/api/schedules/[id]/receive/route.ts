import { requireUser } from "@/lib/server/auth";
import { isoDate } from "@/lib/finance";
import { handle, newId, requireJson } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { BadRequest, parse } from "@/lib/server/schema";

type Stored = { _id: string; customer: string; amount: number; dueDate: string };

export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireUser();
    requireJson(request);
    const { id } = await params;
    const today = (await request.json().catch(() => null))?.date ?? isoDate();
    const db = await getDb();
    const schedules = db.collection<Stored>("schedules");
    // Claiming by delete means only one request can receive it.
    const schedule = await schedules.findOneAndDelete({ _id: id });
    if (!schedule) throw new BadRequest("ไม่พบกำหนดการนี้");
    const txId = newId("TX");
    let income;
    try {
      income = parse("transactions", { date: today, type: "INCOME", business: "เงินกู้", category: "รับชำระเงินกู้", account: "บัญชีธนาคารหลัก", amount: schedule.amount, note: schedule.customer });
      await db.collection<{ _id: string }>("transactions").insertOne({ ...income, _id: txId, createdAt: new Date() } as { _id: string });
    } catch (error) {
      await schedules.insertOne(schedule);
      throw error;
    }
    return { transaction: { ...income, id: txId } };
  });
}
