import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { getDb } from "./db";
import { BadRequest, HttpError } from "./schema";
import { SESSION_COOKIE, type Role, type SessionUser } from "@/lib/auth";

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;
const DAYS = 14;

export type StoredUser = { _id: string; username: string; name: string; role: Role; passwordHash: string; createdAt: Date };
type Session = { _id: string; userId: string; expiresAt: Date };

// Indexes are declared once per server process, not on every request.
let indexes: Promise<unknown> | undefined;
async function authDb() {
  const db = await getDb();
  indexes ??= Promise.all([
    db.collection("users").createIndex({ username: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]).catch((error) => {
    indexes = undefined;
    throw error;
  });
  await indexes;
  return db;
}
export const users = async () => (await authDb()).collection<StoredUser>("users");
export const sessions = async () => (await authDb()).collection<Session>("sessions");

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt, 64)).toString("hex")}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(await derive(password, Buffer.from(salt, "hex"), 64), Buffer.from(hash, "hex"));
}

export function readAccount(body: { username?: unknown; name?: unknown; password?: unknown } | null) {
  const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new BadRequest("ชื่อผู้ใช้ต้องเป็น a-z, 0-9, . _ - ยาว 3–32 ตัว");
  if (!name || name.length > 100) throw new BadRequest("กรุณาใส่ชื่อที่แสดง");
  return { username, name, password: readPassword(body?.password) };
}
export function readPassword(password: unknown) {
  if (typeof password !== "string" || password.length < 8 || password.length > 200) throw new BadRequest("รหัสผ่านต้องยาวอย่างน้อย 8 ตัว");
  return password;
}

// Only the hash of the token is stored, so a database leak does not hand out live sessions.
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + DAYS * 86_400_000);
  const collection = await sessions();
  await collection.insertOne({ _id: tokenHash(token), userId, expiresAt });
  // Secure only over HTTPS, so testing over plain HTTP on the home network still works.
  const secure = (await headers()).get("x-forwarded-proto")?.startsWith("https") ?? false;
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure, path: "/", expires: expiresAt });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await (await sessions()).deleteOne({ _id: tokenHash(token) });
  jar.delete(SESSION_COOKIE);
}

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  // Session and account in one round trip; this runs on every API request.
  const [user] = await (await sessions())
    .aggregate<StoredUser>([
      { $match: { _id: tokenHash(token), expiresAt: { $gt: new Date() } } },
      { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      { $replaceRoot: { newRoot: "$user" } },
    ])
    .toArray();
  return user ? { id: user._id, username: user.username, name: user.name, role: user.role } : null;
}

export async function requireUser(role?: Role) {
  const user = await currentUser();
  if (!user) throw new HttpError(401, "กรุณาเข้าสู่ระบบ");
  if (role && user.role !== role) throw new HttpError(403, "เฉพาะผู้ดูแลเท่านั้น");
  return user;
}
