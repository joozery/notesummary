import { requireUser } from "@/lib/server/auth";
import { handle, requireJson } from "@/lib/server/api";
import { BadRequest, HttpError } from "@/lib/server/schema";
import { encryptLineSecret, readLineConfig, removeLineConfigField, writeLineConfig } from "@/lib/server/line-config";
import { getDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser("ADMIN");
    const config = await readLineConfig();
    const dbHas = await (await getDb()).collection<{ _id: string; channelId?: string; accessTokenEncrypted?: string; channelSecretEncrypted?: string }>("settings").findOne({ _id: "line-integration" }, { projection: { channelId: 1, accessTokenEncrypted: 1, channelSecretEncrypted: 1 } });
    const masked = (value?: string) => value ? `••••••••${value.slice(-4)}` : "";
    const origin = new URL(request.url).origin;
    return {
      channelId: config.channelId ?? "",
      accessToken: masked(config.accessToken),
      channelSecret: masked(config.channelSecret),
      webhookUrl: `${process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || origin}/api/line/webhook`,
      stored: {
        channelId: Boolean(config.channelId),
        accessToken: Boolean(config.accessToken),
        channelSecret: Boolean(config.channelSecret),
        channelIdEditable: Boolean(dbHas?.channelId || !process.env.LINE_CHANNEL_ID),
        channelIdDeletable: Boolean(dbHas?.channelId),
        accessTokenEditable: Boolean(dbHas?.accessTokenEncrypted || !process.env.LINE_CHANNEL_ACCESS_TOKEN),
        accessTokenDeletable: Boolean(dbHas?.accessTokenEncrypted),
        channelSecretEditable: Boolean(dbHas?.channelSecretEncrypted || !process.env.LINE_CHANNEL_SECRET),
        channelSecretDeletable: Boolean(dbHas?.channelSecretEncrypted),
      },
      updatedAt: config.updatedAt?.toISOString() ?? null,
      updatedBy: config.updatedBy ?? null,
      encryptionKeyConfigured: (process.env.LINE_CONFIG_ENCRYPTION_KEY?.trim().length ?? 0) >= 32,
    };
  });
}

export async function PATCH(request: Request) {
  return handle(async () => {
    const user = await requireUser("ADMIN");
    requireJson(request);
    const body = await request.json().catch(() => null);
    if (!body || typeof body.field !== "string" || typeof body.value !== "string") throw new BadRequest("ข้อมูลตั้งค่าไม่ถูกต้อง");
    const value = body.value.trim();
    if (value.length > 500) throw new BadRequest("ค่ายาวเกินกำหนด");
    if (body.field === "channelId") {
      if (!value) throw new BadRequest("กรุณาใส่ Channel ID");
      await writeLineConfig({ channelId: value, updatedBy: user.name });
    } else if (body.field === "accessToken") {
      if (!value) throw new BadRequest("กรุณาใส่ Channel Access Token");
      if ((process.env.LINE_CONFIG_ENCRYPTION_KEY?.trim().length ?? 0) < 32) throw new HttpError(503, "กรุณาตั้ง LINE_CONFIG_ENCRYPTION_KEY ฝั่งเซิร์ฟเวอร์อย่างน้อย 32 ตัวก่อนบันทึก token");
      await writeLineConfig({ accessTokenEncrypted: encryptLineSecret(value), updatedBy: user.name });
    } else if (body.field === "channelSecret") {
      if (!value) throw new BadRequest("กรุณาใส่ Channel Secret");
      if ((process.env.LINE_CONFIG_ENCRYPTION_KEY?.trim().length ?? 0) < 32) throw new HttpError(503, "กรุณาตั้ง LINE_CONFIG_ENCRYPTION_KEY ฝั่งเซิร์ฟเวอร์อย่างน้อย 32 ตัวก่อนบันทึก secret");
      await writeLineConfig({ channelSecretEncrypted: encryptLineSecret(value), updatedBy: user.name });
    } else {
      throw new BadRequest("ไม่รู้จักค่าที่ต้องการบันทึก");
    }
    return { ok: true };
  });
}

export async function DELETE(request: Request) {
  return handle(async () => {
    await requireUser("ADMIN");
    requireJson(request);
    const body = await request.json().catch(() => null);
    const fields: Record<string, "channelId" | "accessTokenEncrypted" | "channelSecretEncrypted"> = {
      channelId: "channelId", accessToken: "accessTokenEncrypted", channelSecret: "channelSecretEncrypted",
    };
    const field = typeof body?.field === "string" ? fields[body.field] : undefined;
    if (!field) throw new BadRequest("ไม่รู้จักค่าที่ต้องการลบ");
    await removeLineConfigField(field);
    return { ok: true };
  });
}

export async function POST() {
  return handle(async () => {
    await requireUser("ADMIN");
    const config = await readLineConfig();
    const accessToken = config.accessToken;
    if (!accessToken) throw new HttpError(400, "ยังไม่ได้ตั้งค่า Channel Access Token");

    let response: Response;
    try {
      response = await fetch("https://api.line.me/v2/bot/info", {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new HttpError(502, "ติดต่อ LINE ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new HttpError(400, "LINE ปฏิเสธ Access Token กรุณาตรวจสอบ token ในค่าตั้งค่าเซิร์ฟเวอร์");
      throw new HttpError(502, `LINE ตอบกลับด้วยสถานะ ${response.status}`);
    }

    const bot = await response.json().catch(() => null) as { displayName?: string; basicId?: string } | null;
    return { ok: true, displayName: bot?.displayName ?? "LINE Official Account", basicId: bot?.basicId ?? null };
  });
}
