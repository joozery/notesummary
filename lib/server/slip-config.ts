import "server-only";
import { getDb } from "./db";
import { decryptLineSecret, encryptLineSecret } from "./line-config";
import { HttpError } from "./schema";

export type OwnedSlipAccount = {
  id: string;
  bank: string;
  holderName: string;
  identifier: string;
  business: string;
  businessOptions?: string[];
  categoriesByBusiness?: Record<string, string[]>;
  categories?: string[];
};

type StoredSlipConfig = {
  _id: "slip-integration";
  accountsEncrypted?: string;
  updatedAt?: Date;
  updatedBy?: string;
};

export type SlipConfig = {
  accounts: OwnedSlipAccount[];
  updatedAt?: Date;
  updatedBy?: string;
};

export async function readSlipConfig(): Promise<SlipConfig> {
  const saved = await (await getDb()).collection<StoredSlipConfig>("settings").findOne({ _id: "slip-integration" });
  try {
    return {
      accounts: saved?.accountsEncrypted ? JSON.parse(decryptLineSecret(saved.accountsEncrypted)) as OwnedSlipAccount[] : [],
      updatedAt: saved?.updatedAt,
      updatedBy: saved?.updatedBy,
    };
  } catch (error) {
    console.error("Unable to decrypt slip settings", error);
    throw new HttpError(500, "อ่านค่าตั้งค่าสลิปที่เข้ารหัสไว้ไม่ได้ กรุณาตรวจสอบ LINE_CONFIG_ENCRYPTION_KEY");
  }
}

export async function writeSlipConfig(update: Partial<StoredSlipConfig>) {
  await (await getDb()).collection<StoredSlipConfig>("settings").updateOne(
    { _id: "slip-integration" },
    { $set: { ...update, updatedAt: new Date() }, $unset: { visionApiKeyEncrypted: "" }, $setOnInsert: { _id: "slip-integration" } },
    { upsert: true },
  );
}

export const encryptSlipSecret = encryptLineSecret;
