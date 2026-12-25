import { hashPassword, readAccount, requireUser, users } from "@/lib/server/auth";
import { handle, newId, requireJson } from "@/lib/server/api";
import { BadRequest } from "@/lib/server/schema";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async () => {
    await requireUser("ADMIN");
    const rows = await (await users()).find({}, { projection: { passwordHash: 0 } }).sort({ createdAt: 1 }).toArray();
    return rows.map(({ _id, username, name, role }) => ({ id: _id, username, name, role }));
  });
}

export function POST(request: Request) {
  return handle(async () => {
    await requireUser("ADMIN");
    requireJson(request);
    const body = await request.json().catch(() => null);
    const { password, ...account } = readAccount(body);
    const role = body?.role === "ADMIN" ? "ADMIN" : "STAFF";
    const collection = await users();
    if (await collection.findOne({ username: account.username })) throw new BadRequest("ชื่อผู้ใช้นี้ถูกใช้แล้ว");
    await collection.insertOne({ _id: newId("US"), ...account, role, passwordHash: await hashPassword(password), createdAt: new Date() });
  });
}
