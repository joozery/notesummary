import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { BadRequest, HttpError } from "./schema";

export const newId = (prefix: string) => `${prefix}-${randomUUID().slice(0, 8).toUpperCase()}`;

export async function handle(work: () => Promise<unknown>) {
  try {
    return NextResponse.json((await work()) ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    // Driver errors can contain the host or user name, so only the server log gets them.
    console.error(error);
    return NextResponse.json({ error: "เชื่อมต่อฐานข้อมูลไม่สำเร็จ" }, { status: 500 });
  }
}

/** Reject form posts from other sites, which would otherwise ride on the saved password. */
export function requireJson(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new BadRequest("ต้องส่งข้อมูลแบบ JSON");
}
