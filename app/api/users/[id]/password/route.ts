import { hashPassword, readPassword, requireUser, sessions, startSession, users, verifyPassword } from "@/lib/server/auth";
import { handle, requireJson } from "@/lib/server/api";
import { BadRequest, HttpError } from "@/lib/server/schema";

export function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const actor = await requireUser();
    requireJson(request);
    const { id } = await params;
    if (actor.id !== id && actor.role !== "ADMIN") throw new HttpError(403, "เฉพาะผู้ดูแลเท่านั้น");
    const body = await request.json().catch(() => null);
    const password = readPassword(body?.password);
    const collection = await users();
    const user = await collection.findOne({ _id: id });
    if (!user) throw new BadRequest("ไม่พบผู้ใช้");
    if (actor.id === id && !(await verifyPassword(String(body?.current ?? ""), user.passwordHash))) throw new BadRequest("รหัสผ่านปัจจุบันไม่ถูกต้อง");
    await collection.updateOne({ _id: id }, { $set: { passwordHash: await hashPassword(password) } });
    // A new password signs the account out everywhere else.
    await (await sessions()).deleteMany({ userId: id });
    if (actor.id === id) await startSession(id);
  });
}
