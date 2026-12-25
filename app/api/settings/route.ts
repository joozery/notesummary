import { requireUser } from "@/lib/server/auth";
import { handle, requireJson } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { BadRequest } from "@/lib/server/schema";

export const dynamic = "force-dynamic";
type Stored = { _id: string; workspace: string; remind: boolean };
const settings = async () => (await getDb()).collection<Stored>("settings");

export function GET() {
  return handle(async () => {
    await requireUser();
    const saved = await (await settings()).findOne({ _id: "workspace" });
    return { workspace: saved?.workspace ?? "MoneyFlow", remind: saved?.remind ?? true };
  });
}

export function PUT(request: Request) {
  return handle(async () => {
    await requireUser("ADMIN");
    requireJson(request);
    const body = await request.json().catch(() => null);
    if (typeof body?.workspace !== "string" || !body.workspace.trim() || body.workspace.length > 200 || typeof body.remind !== "boolean") throw new BadRequest("ข้อมูลไม่ถูกต้อง");
    await (await settings()).updateOne({ _id: "workspace" }, { $set: { workspace: body.workspace.trim(), remind: body.remind } }, { upsert: true });
  });
}
