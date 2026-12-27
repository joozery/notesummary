import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { getDb } from "./db";
import { HttpError } from "./schema";

export type LineConfig = {
  _id: "line-integration";
  channelId?: string;
  accessToken?: string;
  channelSecret?: string;
  updatedAt?: Date;
  updatedBy?: string;
};

type StoredLineConfig = Omit<LineConfig, "accessToken" | "channelSecret"> & {
  accessTokenEncrypted?: string;
  channelSecretEncrypted?: string;
};

const collection = async () => (await getDb()).collection<StoredLineConfig>("settings");

function encryptionKey() {
  const secret = process.env.LINE_CONFIG_ENCRYPTION_KEY?.trim();
  if (!secret || secret.length < 32) throw new Error("LINE_CONFIG_ENCRYPTION_KEY must contain at least 32 characters");
  return createHash("sha256").update(secret).digest();
}

export function encryptLineSecret(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64url")).join(".");
}

export function decryptLineSecret(value: string) {
  const [ivPart, tagPart, ciphertextPart] = value.split(".");
  if (!ivPart || !tagPart || !ciphertextPart) throw new Error("Invalid encrypted LINE setting");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivPart, "base64url"));
  decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertextPart, "base64url")), decipher.final()]).toString("utf8");
}

export async function readLineConfig(): Promise<LineConfig> {
  const saved = await (await collection()).findOne({ _id: "line-integration" });
  let accessToken: string | undefined;
  let channelSecret: string | undefined;
  try {
    accessToken = saved?.accessTokenEncrypted ? decryptLineSecret(saved.accessTokenEncrypted) : process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim();
    channelSecret = saved?.channelSecretEncrypted ? decryptLineSecret(saved.channelSecretEncrypted) : process.env.LINE_CHANNEL_SECRET?.trim();
  } catch (error) {
    console.error("Unable to decrypt LINE integration settings", error);
    throw new HttpError(500, "อ่านค่าตั้งค่า LINE ที่เข้ารหัสไว้ไม่ได้ กรุณาตรวจสอบ LINE_CONFIG_ENCRYPTION_KEY");
  }
  return {
    _id: "line-integration",
    channelId: saved?.channelId ?? process.env.LINE_CHANNEL_ID?.trim(),
    accessToken,
    channelSecret,
    updatedAt: saved?.updatedAt,
    updatedBy: saved?.updatedBy,
  };
}

export async function writeLineConfig(update: Partial<StoredLineConfig>) {
  await (await collection()).updateOne(
    { _id: "line-integration" },
    { $set: { ...update, updatedAt: new Date() }, $setOnInsert: { _id: "line-integration" } },
    { upsert: true },
  );
}

export async function removeLineConfigField(field: "channelId" | "accessTokenEncrypted" | "channelSecretEncrypted") {
  await (await collection()).updateOne({ _id: "line-integration" }, { $unset: { [field]: "" }, $set: { updatedAt: new Date() } });
}
