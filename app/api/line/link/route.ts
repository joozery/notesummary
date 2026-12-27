import { createHash, randomBytes } from "node:crypto";
import { requireUser } from "@/lib/server/auth";
import { handle, requireJson } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { BadRequest } from "@/lib/server/schema";

export const dynamic = "force-dynamic";

type LinkDoc = { _id: string; appUserId: string; appUserName: string; appUsername?: string; appRole?: string; linkedAt?: Date };
type CodeDoc = { _id: string; appUserId: string; appUserName: string; appUsername: string; appRole: string; createdAt: Date; expiresAt: Date };

const codeHash = (code: string) => createHash("sha256").update(code.trim().toUpperCase()).digest("hex");

export function GET() {
  return handle(async () => {
    const user = await requireUser();
    const linked = await (await getDb()).collection<LinkDoc>("line-user-links").findOne({ appUserId: user.id });
    return {
      linked: Boolean(linked),
      userName: linked?.appUserName ?? user.name,
      lineUserPreview: typeof linked?._id === "string" ? `${linked._id.slice(0, 5)}…${linked._id.slice(-4)}` : null,
      linkedAt: linked?.linkedAt instanceof Date ? linked.linkedAt.toISOString() : null,
    };
  });
}

export function POST(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    requireJson(request);
    const body = await request.json().catch(() => null);
    if (body?.action !== "create-code") throw new BadRequest("คำสั่งไม่ถูกต้อง");
    const db = await getDb();
    const links = db.collection<LinkDoc>("line-user-links");
    await links.createIndex({ appUserId: 1 }, { unique: true });
    const existing = await links.findOne({ appUserId: user.id });
    if (existing) throw new BadRequest("บัญชีนี้ผูก LINE อยู่แล้ว กรุณายกเลิกการผูกก่อน");

    const codes = db.collection<CodeDoc>("line-link-codes");
    await codes.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    const code = randomBytes(4).toString("hex").toUpperCase();
    const expiresAt = new Date(Date.now() + 10 * 60_000);
    await codes.deleteMany({ appUserId: user.id });
    await codes.insertOne({ _id: codeHash(code), appUserId: user.id, appUserName: user.name, appUsername: user.username, appRole: user.role, createdAt: new Date(), expiresAt });
    return { code, expiresAt: expiresAt.toISOString() };
  });
}

export function DELETE() {
  return handle(async () => {
    const user = await requireUser();
    const db = await getDb();
    const links = db.collection<LinkDoc>("line-user-links");
    const linked = await links.findOne({ appUserId: user.id }, { projection: { _id: 1 } });
    if (typeof linked?._id === "string") await db.collection<{ _id: string }>("line-pending-transactions").deleteOne({ _id: linked._id });
    await links.deleteOne({ appUserId: user.id });
    await db.collection<CodeDoc>("line-link-codes").deleteMany({ appUserId: user.id });
    return { ok: true };
  });
}
