import { hashPassword, readAccount, startSession, users } from "@/lib/server/auth";
import { handle, newId, requireJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/schema";

/** Creates the first administrator. Closed as soon as any account exists. */
export function POST(request: Request) {
  return handle(async () => {
    requireJson(request);
    const body = await request.json().catch(() => null);
    const code = process.env.SETUP_CODE;
    if (!code && process.env.NODE_ENV === "production") throw new HttpError(403, "ตั้งค่า SETUP_CODE บน server ก่อนสร้างบัญชีแรก");
    if (code && body?.code !== code) throw new HttpError(403, "รหัสติดตั้งไม่ถูกต้อง");
    const { password, ...account } = readAccount(body);
    const collection = await users();
    if (await collection.countDocuments()) throw new HttpError(403, "มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบ");
    const id = newId("US");
    await collection.insertOne({ _id: id, ...account, role: "ADMIN", passwordHash: await hashPassword(password), createdAt: new Date() });
    await startSession(id);
  });
}
