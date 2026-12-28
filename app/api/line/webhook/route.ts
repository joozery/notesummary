import { createHmac, timingSafeEqual } from "node:crypto";
import { handle } from "@/lib/server/api";
import { HttpError } from "@/lib/server/schema";
import { readLineConfig } from "@/lib/server/line-config";
import { claimLineEvent, processLineEvent, type LineEvent } from "@/lib/server/line-bot";

export const dynamic = "force-dynamic";

type Payload = { events?: LineEvent[] };

export async function POST(request: Request) {
  return handle(async () => {
    const raw = await request.text();
    const signature = request.headers.get("x-line-signature");
    const config = await readLineConfig();
    if (!config.channelSecret) throw new HttpError(503, "LINE Channel Secret ยังไม่ได้ตั้งค่า");
    if (!signature) throw new HttpError(401, "ไม่พบลายเซ็นจาก LINE");

    const expected = createHmac("sha256", config.channelSecret).update(raw, "utf8").digest();
    let received: Buffer;
    try { received = Buffer.from(signature, "base64"); } catch { throw new HttpError(401, "ลายเซ็น LINE ไม่ถูกต้อง"); }
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) throw new HttpError(401, "ลายเซ็น LINE ไม่ถูกต้อง");

    let payload: Payload;
    try { payload = JSON.parse(raw) as Payload; } catch { throw new HttpError(400, "Webhook JSON ไม่ถูกต้อง"); }
    if (payload.events !== undefined && !Array.isArray(payload.events)) throw new HttpError(400, "Webhook events ไม่ถูกต้อง");
    // LINE also sends an empty events array when checking the webhook URL.
    const forwardedHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? "https";
    const publicOrigin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/u, "")
      ?? (forwardedHost ? `${forwardedProto}://${forwardedHost}` : new URL(request.url).origin);
    for (const event of payload.events ?? []) {
      const claim = await claimLineEvent(event);
      if (!claim.claimed) continue;
      try {
        await processLineEvent(event, publicOrigin);
      } catch (error) {
        await claim.collection.deleteOne({ _id: claim.id });
        console.error("LINE webhook event processing failed", error);
        throw new HttpError(502, "ประมวลผลข้อความ LINE ไม่สำเร็จ กรุณาลองส่งอีกครั้ง");
      }
    }
    return { ok: true };
  });
}
