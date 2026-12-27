import { randomBytes } from "node:crypto";
import { businesses } from "@/lib/finance";
import { requireUser } from "@/lib/server/auth";
import { handle, requireJson } from "@/lib/server/api";
import { BadRequest, HttpError } from "@/lib/server/schema";
import { encryptSlipSecret, readSlipConfig, writeSlipConfig, type OwnedSlipAccount } from "@/lib/server/slip-config";
import { checkSlipOcrReady } from "@/lib/server/slip-ocr";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const masked = (value: string) => value.length <= 4 ? "••••" : "••••••" + value.slice(-4);

export function GET() {
  return handle(async () => {
    await requireUser("ADMIN");
    const config = await readSlipConfig();
    return {
      accounts: config.accounts.map(({ id, bank, holderName, identifier, business, categories }) => ({ id, bank, holderName, identifierPreview: masked(identifier), business, categories: categories ?? [] })),
      encryptionKeyConfigured: (process.env.LINE_CONFIG_ENCRYPTION_KEY?.trim().length ?? 0) >= 32,
      updatedAt: config.updatedAt?.toISOString() ?? null,
      updatedBy: config.updatedBy ?? null,
    };
  });
}

export function PUT(request: Request) {
  return handle(async () => {
    const user = await requireUser("ADMIN");
    requireJson(request);
    const body = await request.json().catch(() => null);
    if (!body || !Array.isArray(body.accounts)) throw new BadRequest("ข้อมูลบัญชีไม่ถูกต้อง");
    if (body.accounts.length > 20) throw new BadRequest("เพิ่มบัญชีได้ไม่เกิน 20 บัญชี");
    if ((process.env.LINE_CONFIG_ENCRYPTION_KEY?.trim().length ?? 0) < 32) throw new HttpError(503, "กรุณาตั้ง LINE_CONFIG_ENCRYPTION_KEY ฝั่งเซิร์ฟเวอร์อย่างน้อย 32 ตัวก่อนบันทึกข้อมูลบัญชี");
    const current = await readSlipConfig();
    const accounts: OwnedSlipAccount[] = body.accounts.map((entry: unknown) => {
      if (!entry || typeof entry !== "object") throw new BadRequest("ข้อมูลบัญชีไม่ถูกต้อง");
      const value = entry as Record<string, unknown>;
      const bank = typeof value.bank === "string" ? value.bank.trim() : "";
      const holderName = typeof value.holderName === "string" ? value.holderName.trim() : "";
      const suppliedIdentifier = typeof value.identifier === "string" ? value.identifier.trim() : "";
      const business = typeof value.business === "string" ? value.business : "";
      const categories = Array.isArray(value.categories) ? [...new Set(value.categories.filter((category): category is string => typeof category === "string").map((category) => category.trim()).filter(Boolean))] : [];
      const id = typeof value.id === "string" && /^[a-zA-Z0-9-]{1,80}$/.test(value.id) ? value.id : randomBytes(10).toString("hex");
      const identifier = suppliedIdentifier || current.accounts.find((account) => account.id === id)?.identifier || "";
      if (!bank || bank.length > 80 || !holderName || holderName.length > 100 || identifier.length < 4 || identifier.length > 100 || !businesses.includes(business as typeof businesses[number]) || categories.length > 10 || categories.some((category) => category.length > 40)) {
        throw new BadRequest("กรุณาตรวจชื่อธนาคาร ชื่อบัญชี เลขบัญชี/พร้อมเพย์ และกิจการ");
      }
      return { id, bank, holderName, identifier, business, categories };
    });

    const update: Record<string, unknown> = { accountsEncrypted: encryptSlipSecret(JSON.stringify(accounts)), updatedBy: user.name };
    await writeSlipConfig(update);
    return { ok: true };
  });
}

export function POST(request: Request) {
  return handle(async () => {
    await requireUser("ADMIN");
    requireJson(request);
    const body = await request.json().catch(() => null);
    if (body?.action !== "test") throw new BadRequest("คำสั่งทดสอบไม่ถูกต้อง");
    try {
      await checkSlipOcrReady();
    } catch {
      throw new HttpError(503, "เริ่มระบบ OCR ในเครื่องไม่สำเร็จ กรุณาตรวจอินเทอร์เน็ตของเซิร์ฟเวอร์และลองใหม่");
    }
    return { ok: true };
  });
}
