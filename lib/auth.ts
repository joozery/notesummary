export const SESSION_COOKIE = "mf_session";
export type Role = "ADMIN" | "STAFF";
export const roleText: Record<Role, string> = { ADMIN: "ผู้ดูแล", STAFF: "พนักงาน" };
export type SessionUser = { id: string; username: string; name: string; role: Role };
