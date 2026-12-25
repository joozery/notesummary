import { hashPassword, startSession, users, verifyPassword } from "@/lib/server/auth";
import { handle, requireJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/schema";

const LIMIT = 5;
const WINDOW = 15 * 60_000;
// Per server process, which suits a single instance.
const failures = new Map<string, { count: number; until: number }>();

export function POST(request: Request) {
  return handle(async () => {
    requireJson(request);
    const body = await request.json().catch(() => null);
    const username = typeof body?.username === "string" ? body.username.trim().toLowerCase().slice(0, 64) : "";
    const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
    const entry = failures.get(username);
    if (entry && entry.until < Date.now()) failures.delete(username);
    if ((failures.get(username)?.count ?? 0) >= LIMIT) throw new HttpError(429, "ลองผิดหลายครั้ง กรุณารอ 15 นาที");
    const user = await (await users()).findOne({ username });
    // Hash even for unknown names so response time does not reveal which accounts exist.
    const ok = user ? await verifyPassword(password, user.passwordHash) : (await hashPassword(password), false);
    if (!user || !ok) {
      failures.set(username, { count: (failures.get(username)?.count ?? 0) + 1, until: Date.now() + WINDOW });
      throw new HttpError(401, "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
    }
    failures.delete(username);
    await startSession(user._id);
  });
}
