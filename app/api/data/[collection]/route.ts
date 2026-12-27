import { requireUser } from "@/lib/server/auth";
import { handle, newId, requireJson } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { BadRequest, collections, parse, type Collection } from "@/lib/server/schema";

type Context = { params: Promise<{ collection: string }> };
const prefix: Record<Collection, string> = { loans: "LN", transactions: "TX", customers: "CUS", schedules: "SC", records: "RC" };

async function target({ params }: Context) {
  const name = (await params).collection as Collection;
  if (!collections.includes(name)) throw new BadRequest("ไม่รู้จักชุดข้อมูลนี้");
  return name;
}

export function POST(request: Request, context: Context) {
  return handle(async () => {
    const user = await requireUser();
    requireJson(request);
    const name = await target(context);
    const item = parse(name, await request.json().catch(() => null));
    const db = await getDb();
    const id = newId(prefix[name]);
    const audit = name === "transactions" ? { recordedBy: user.name, recordedByUserId: user.id, source: "WEB" } : {};
    await db.collection<{ _id: string; [key: string]: unknown }>(name).insertOne({ ...item, ...audit, _id: id, createdAt: new Date() });
    return { ...item, ...audit, id };
  });
}

export function DELETE(request: Request, context: Context) {
  return handle(async () => {
    await requireUser();
    requireJson(request);
    const name = await target(context);
    const ids = (await request.json().catch(() => null))?.ids;
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) throw new BadRequest("ข้อมูลไม่ถูกต้อง: ids");
    const db = await getDb();
    await db.collection<{ _id: string }>(name).deleteMany({ _id: { $in: ids } });
  });
}
