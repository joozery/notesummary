import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { getDb } from "./db";
import { parse } from "./schema";
import { businesses } from "@/lib/finance";
import { readLineConfig } from "./line-config";
import { readSlipConfig, type OwnedSlipAccount } from "./slip-config";
import { recognizeSlip } from "./slip-ocr";

type TransactionType = "INCOME" | "EXPENSE";
type LineUserLink = { _id: string; appUserId: string; appUserName: string; appUsername: string; appRole: string; linkedAt: Date };
type LinkCode = { _id: string; appUserId: string; appUserName: string; appUsername: string; appRole: string; createdAt: Date; expiresAt: Date };
type StoredTransaction = { _id: string; slipFingerprint?: string; [key: string]: unknown };
type DraftItem = { date: string; time: string; type: TransactionType | null; business: string; category: string; customerName?: string; amount: number; account: string; note: string };
type PendingDraft = { _id: string; pendingId: string; appUserId: string; recordedBy: string; items: DraftItem[]; reviewNote?: string; businessOptions?: string[]; businessCategoryOptions?: Record<string, string[]>; categoryOptions?: string[]; customerNameOptions?: string[]; awaitingCustomerName?: boolean; awaitingCustomCategory?: boolean; slipFingerprint?: string; createdAt: Date; expiresAt: Date };
export type LineEvent = {
  type?: string;
  webhookEventId?: string;
  replyToken?: string;
  source?: { type?: string; userId?: string };
  message?: { type?: string; id?: string; text?: string };
  postback?: { data?: string };
};

type LineMessage = { type: "text"; text: string } | { type: "flex"; altText: string; contents: Record<string, unknown> };

const lineCodeHash = (code: string) => createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
const norm = (value: string) => value.toLocaleLowerCase("th-TH").replace(/[\s\p{P}\p{S}]/gu, "");

function bangkokParts(date = new Date()) {
  return Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date).map((part) => [part.type, part.value]));
}

function inferDate(text: string) {
  const now = bangkokParts();
  let date = now.year + "-" + now.month + "-" + now.day;
  const iso = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  const slash = text.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
  if (iso) date = iso[1] + "-" + iso[2].padStart(2, "0") + "-" + iso[3].padStart(2, "0");
  else if (slash) {
    let year = Number(slash[3]);
    if (year < 100) year += 2000;
    if (year > 2400) year -= 543;
    date = year + "-" + slash[2].padStart(2, "0") + "-" + slash[1].padStart(2, "0");
  } else if (/เมื่อวาน/u.test(text)) {
    const today = new Date(date + "T12:00:00+07:00");
    today.setDate(today.getDate() - 1);
    const p = bangkokParts(today);
    date = p.year + "-" + p.month + "-" + p.day;
  }
  const time = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  return { date, time: time ? time[1].padStart(2, "0") + ":" + time[2] : now.hour + ":" + now.minute };
}

function detectType(text: string): TransactionType | null {
  const value = text.trim();
  if (/(?:ถูกรางวัล|ถูกรางวัลหวย|ถูกหวย|ขายหวย|รับโพย)/u.test(value)) return "INCOME";
  if (/หวย/u.test(value)) return "EXPENSE";
  // A named person who "จ่าย" is money paid to the account owner (income).
  if (/^(?:(?:พี่|น้อง|คุณ|นาย|นาง|ลูกค้า)\s*)?[\p{L}\p{N}]{1,20}\s*จ่าย/u.test(value) && !/^จ่าย/u.test(value)) return "INCOME";
  if (/(?:รายรับ|รายได้|เงินเดือน|รับเงิน|รับโอน|ขายได้|ได้ค่า)/u.test(value)) return "INCOME";
  if (/(?:รายจ่าย|ค่าใช้จ่าย|ซื้อ|ชำระ|จ่าย|^ค่า)/u.test(value)) return "EXPENSE";
  return null;
}

function categoryText(description: string) {
  return description
    .replace(/^(?:(?:พี่|น้อง|คุณ|นาย|นาง|ลูกค้า)\s*)?[\p{L}\p{N}]{1,20}\s*จ่าย\s*/u, "")
    .replace(/^(?:รายรับ|รายจ่าย|รับเงิน|รับโอน|รับ|จ่าย|ซื้อ|ชำระ)\s*[:：-]?\s*/u, "")
    .replace(/^[\s:：,;|_-]+|[\s:：,;|_-]+$/gu, "")
    .trim();
}

function inferBusiness(text: string) {
  if (/ยาง/u.test(text)) return "ร้านยาง";
  if (/(?:จำนำ|รถ)/u.test(text)) return "จำนำรถ";
  if (/คอนโด|ห้องเช่า/u.test(text)) return "คอนโด";
  if (/เช่าชุด|ชุดเช่า/u.test(text)) return "ร้านเช่าชุด";
  if (/เงินกู้|ลูกหนี้|ดอกเบี้ย/u.test(text)) return "เงินกู้";
  if (/(?:หวย|โพย|สลาก)/u.test(text)) return "หวย";
  return "ส่วนตัว";
}

async function existingCategories(business?: string) {
  const values = await (await getDb()).collection("transactions").distinct("category", business ? { business } : {});
  return values.filter((value): value is string => typeof value === "string" && value.trim().length > 0 && !businesses.includes(value.trim() as typeof businesses[number]));
}

async function existingLotteryCustomers() {
  const values = await (await getDb()).collection("transactions").distinct("customerName", { business: "หวย" });
  return [...new Set(values.filter((value): value is string => typeof value === "string" && value.trim().length > 0).map((value) => value.trim()))].sort((a, b) => a.localeCompare(b, "th"));
}

function matchCategory(candidate: string, categories: string[]) {
  const key = norm(candidate);
  if (!key) return candidate;
  const match = categories
    .map((category) => ({ category, key: norm(category) }))
    .filter((entry) => entry.key && (key.includes(entry.key) || entry.key.includes(key)))
    .sort((a, b) => b.key.length - a.key.length)[0];
  return match?.category ?? candidate;
}

function accountHit(lines: string[], account: OwnedSlipAccount) {
  const accountDigits = account.identifier.replace(/\D/g, "");
  const ownerKey = norm(account.holderName);
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const lineDigits = line.replace(/\D/g, "");
    const matchedByNumber = accountDigits.length >= 4 && lineDigits.includes(accountDigits);
    const matchedByName = ownerKey.length >= 4 && norm(line).includes(ownerKey);
    if (!matchedByNumber && !matchedByName) continue;
    let receiverDistance = Number.POSITIVE_INFINITY;
    let senderDistance = Number.POSITIVE_INFINITY;
    for (let contextIndex = Math.max(0, index - 2); contextIndex < Math.min(lines.length, index + 3); contextIndex++) {
      const contextLine = lines[contextIndex].toLocaleLowerCase("th-TH");
      const distance = Math.abs(contextIndex - index);
      if (/ผู้รับ|ปลายทาง|ไปยัง|เข้าบัญชี|รับเงิน|to\s*account|receiver|^ถึง/u.test(contextLine)) receiverDistance = Math.min(receiverDistance, distance);
      if (/ผู้โอน|ต้นทาง|จากบัญชี|ผู้ส่ง|from\s*account|sender|^จาก/u.test(contextLine)) senderDistance = Math.min(senderDistance, distance);
    }
    if (receiverDistance !== senderDistance) return { account, side: receiverDistance < senderDistance ? "receiver" as const : "sender" as const, matchedByNumber, strongNumberMatch: matchedByNumber && accountDigits.length >= 8 };
  }
  return null;
}

function extractSlipAmount(text: string) {
  const labelled = [...new Set([...text.matchAll(/(?:จำนวนเงิน|ยอดเงิน|ยอดโอน|amount|total)[^\d]{0,16}([\d,]+(?:\.\d{1,2})?)/giu)]
    .map((match) => Number(match[1].replace(/,/g, "")))
    .filter((amount) => Number.isFinite(amount) && amount > 0))];
  if (labelled.length === 1) return labelled[0];
  if (labelled.length > 1) return undefined;
  const currencyAmounts = [...new Set([...text.matchAll(/([\d,]+(?:\.\d{1,2})?)\s*(?:บาท|THB|฿)/giu)]
    .map((match) => Number(match[1].replace(/,/g, "")))
    .filter((amount) => Number.isFinite(amount) && amount > 0))];
  if (currencyAmounts.length === 1) return currencyAmounts[0];
  if (currencyAmounts.length > 1) return undefined;
  const decimal = [...new Set([...text.matchAll(/([\d,]+\.\d{2})(?=\s*(?:บาท|THB|฿)?(?:\s|$))/giu)]
    .map((match) => Number(match[1].replace(/,/g, "")))
    .filter((amount) => Number.isFinite(amount) && amount > 0))];
  return decimal.length === 1 ? decimal[0] : undefined;
}

async function getSlipOcrText(messageId: string, accessToken: string) {
  const contentResponse = await fetch("https://api-data.line.me/v2/bot/message/" + encodeURIComponent(messageId) + "/content", {
    headers: { Authorization: "Bearer " + accessToken }, cache: "no-store", signal: AbortSignal.timeout(15_000),
  });
  if (!contentResponse.ok) throw new Error("Unable to download LINE image content: " + contentResponse.status);
  const contentLength = Number(contentResponse.headers.get("content-length") ?? 0);
  if (contentLength > 10 * 1024 * 1024) throw new Error("LINE image is too large");
  const bytes = Buffer.from(await contentResponse.arrayBuffer());
  if (bytes.length > 10 * 1024 * 1024) throw new Error("LINE image is too large");
  return recognizeSlip(bytes);
}

async function handleSlipImage(lineUserId: string, messageId: string, replyToken: string, origin?: string) {
  const db = await getDb();
  const user = await db.collection<LineUserLink>("line-user-links").findOne({ _id: lineUserId });
  if (!user) return reply(replyToken, "กรุณาผูก LINE กับบัญชี MoneyFlow ก่อนส่งสลิปครับ");
  const pendingCollection = db.collection<PendingDraft>("line-pending-transactions");
  const existingPending = await pendingCollection.findOne({ _id: lineUserId });
  if (existingPending && existingPending.expiresAt > new Date()) return reply(replyToken, confirmationMessage(existingPending.items, existingPending.reviewNote, origin, existingPending.businessOptions, existingPending.categoryOptions, existingPending.customerNameOptions));

  const [lineConfig, slipConfig] = await Promise.all([readLineConfig(), readSlipConfig()]);
  if (!lineConfig.accessToken) return reply(replyToken, "ยังไม่ได้ตั้งค่า LINE Channel Access Token ครับ");
  let text: string;
  try { text = await getSlipOcrText(messageId, lineConfig.accessToken); }
  catch (error) {
    console.error("LINE slip OCR failed", error);
    return reply(replyToken, "อ่านรูปสลิปไม่สำเร็จครับ ลองส่งภาพชัด ๆ เต็มภาพอีกครั้ง หรือพิมพ์รายการเป็นข้อความได้เลย");
  }
  if (!text) return reply(replyToken, "ไม่พบข้อความบนรูปสลิปครับ ลองส่งภาพที่คมชัดและเห็นสลิปเต็มใบ");
  const amount = extractSlipAmount(text);
  if (!amount) return reply(replyToken, "อ่านยอดเงินจากสลิปไม่ชัดครับ กรุณาส่งภาพใหม่หรือพิมพ์รายการพร้อมยอดเงิน");

  const accountMatches = slipConfig.accounts.map((account) => accountHit(text.split(/\r?\n/u), account)).filter((match): match is NonNullable<ReturnType<typeof accountHit>> => Boolean(match));
  const matchedSides = new Set(accountMatches.map((match) => match.side));
  const conflictingAccounts = matchedSides.size > 1;
  const accountMatch = conflictingAccounts ? undefined : accountMatches.sort((a, b) => Number(b.strongNumberMatch) - Number(a.strongNumberMatch))[0];
  const type = accountMatch?.side === "receiver" ? "INCOME" : accountMatch?.side === "sender" ? "EXPENSE" : null;
  const now = inferDate(text);
  const fingerprint = createHash("sha256").update(norm(text)).digest("hex");
  const transactions = db.collection("transactions");
  if (await transactions.findOne({ slipFingerprint: fingerprint })) return reply(replyToken, "พบสลิปนี้ในรายการที่บันทึกแล้ว จึงไม่เริ่มรายการซ้ำครับ");
  const businessOptions = accountMatch?.account.businessOptions?.length ? accountMatch.account.businessOptions : accountMatch ? [accountMatch.account.business] : [inferBusiness(text)];
  const business = businessOptions.length > 1 ? "รอเลือกกิจการ" : businessOptions[0];
  const businessCategoryOptions = accountMatch?.account.categoriesByBusiness ?? {};
  const categoryOptions = business === "รอเลือกกิจการ" || business === "หวย" ? [] : (businessCategoryOptions[business]?.length ? businessCategoryOptions[business] : await existingCategories(business));
  const category = business === "หวย" ? "" : "รอเลือกหมวด";
  const customerNameOptions = business === "หวย" ? await existingLotteryCustomers() : [];
  const item: DraftItem = {
    date: now.date, time: now.time, type,
    business,
    category,
    ...(business === "หวย" ? { customerName: "" } : {}),
    amount,
    account: accountMatch ? `${accountMatch.account.bank} · ${accountMatch.account.holderName}` : "บัญชีธนาคารหลัก",
    note: "บันทึกจากสลิปโอนเงิน" + (accountMatch ? ` · ${accountMatch.account.holderName}` : ""),
  };
  const reviewNote = conflictingAccounts
    ? "พบข้อมูลบัญชีของเราทั้งฝั่งผู้โอนและผู้รับ กรุณาตรวจสอบประเภทก่อน"
    : businessOptions.length > 1
    ? `บัญชีนี้ใช้หลายกิจการ: ${businessOptions.join(", ")}`
    : business === "หวย"
    ? customerNameOptions.length ? "เลือกลูกค้าจากชื่อที่เคยใช้ หรือเลือกอื่นๆ เพื่อระบุชื่อใหม่" : 'ยังไม่มีชื่อที่เคยใช้ กด “ระบุชื่อลูกค้า” แล้วพิมพ์ชื่อได้เลย เช่น “จู”'
    : categoryOptions.length > 0
    ? `เลือกหมวดที่มี หรือเลือก “อื่นๆ โปรดระบุเอง”`
    : accountMatch
    ? `จับคู่บัญชี ${accountMatch.account.holderName} (${accountMatch.account.bank}) กับฝั่ง${accountMatch.side === "receiver" ? "ผู้รับ" : "ผู้โอน"}`
    : "ยังจับคู่บัญชีกับฝั่งผู้โอน/ผู้รับไม่ได้ กรุณาตรวจสอบประเภทก่อน";
  await savePending(lineUserId, user, [item], {
    reviewNote,
    ...(businessOptions.length > 1 ? { businessOptions, businessCategoryOptions } : {}),
    ...(categoryOptions.length > 0 ? { categoryOptions } : {}),
    ...(business === "หวย" ? { customerNameOptions } : {}),
    slipFingerprint: fingerprint,
  });
  return reply(replyToken, confirmationMessage([item], reviewNote, origin, businessOptions.length > 1 ? businessOptions : undefined, categoryOptions.length > 0 ? categoryOptions : undefined, business === "หวย" ? customerNameOptions : undefined));
}

async function parseMessage(text: string): Promise<DraftItem[]> {
  const datetime = inferDate(text);
  const dateRemoved = text
    .replace(/\b\d{4}-\d{1,2}-\d{1,2}\b/g, " ")
    .replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, " ")
    .replace(/เมื่อวาน|วันนี้|เมื่อเช้า|เมื่อคืน/gu, " ")
    .replace(/\b([01]?\d|2[0-3]):[0-5]\d\b/g, " ");
  const items: DraftItem[] = [];
  const amountPattern = /([^0-9]+?)(\d[\d,]*(?:\.\d{1,2})?)(?:\s*(?:บาท|฿))?/gu;

  for (const line of dateRemoved.split(/[\n;]+/u)) {
    amountPattern.lastIndex = 0;
    for (const match of line.matchAll(amountPattern)) {
      const description = (match[1] ?? "").trim();
      const amount = Number((match[2] ?? "").replace(/,/g, ""));
      if (!description || !Number.isFinite(amount)) continue;
      const business = inferBusiness(description);
      const type = detectType(description) ?? detectType(line);
      const rawCategoryCandidate = categoryText(description) || description;
      const categoryCandidate = norm(rawCategoryCandidate) === norm(business) ? business === "หวย" ? type === "INCOME" ? "ขายหวย" : "ซื้อหวย" : "ทั่วไป" : rawCategoryCandidate;
      const categories = business === "หวย" ? [] : await existingCategories(business);
      const lottery = business === "หวย";
      items.push({
        date: datetime.date,
        time: datetime.time,
        type,
        business: businesses.includes(business as typeof businesses[number]) ? business : "ส่วนตัว",
        category: lottery ? "" : matchCategory(categoryCandidate, categories) || categoryCandidate,
        ...(lottery ? { customerName: "" } : {}),
        amount,
        account: business === "ร้านยาง" ? "เงินสดหน้าร้าน" : "บัญชีธนาคารหลัก",
        note: description,
      });
    }
  }
  return items;
}

function formatAmount(value: number) {
  return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 }).format(value);
}

function summary(items: DraftItem[]) {
  return items.map((item, index) => {
    const type = item.type === "INCOME" ? "รายรับ" : item.type === "EXPENSE" ? "รายจ่าย" : "ยังไม่ระบุประเภท";
    const prefix = items.length > 1 ? String(index + 1) + ". " : "";
    const detail = item.business === "หวย" ? "ลูกค้า " + (item.customerName || "รอระบุชื่อ") : item.category;
    return prefix + type + " · " + detail + " · " + formatAmount(item.amount) + " บาท · " + item.date + " " + item.time;
  }).join("\n");
}

function confirmationText(items: DraftItem[], reviewNote?: string) {
  const missingType = items.some((item) => !item.type);
  const missingBusiness = items.some((item) => item.business === "รอเลือกกิจการ");
  const missingCustomer = items.some((item) => item.business === "หวย" && !item.customerName);
  const missingCategory = items.some((item) => item.business !== "หวย" && item.category === "รอเลือกหมวด");
  if (missingBusiness) return summary(items) + (reviewNote ? "\n\n🔎 " + reviewNote : "") + '\n\nบัญชีนี้ใช้หลายกิจการ ตอบ "กิจการ <ชื่อกิจการ>" เพื่อเลือกก่อนครับ';
  if (missingCustomer) return summary(items) + (reviewNote ? "\n\n🔎 " + reviewNote : "") + '\n\nกรุณาระบุชื่อลูกค้า ตอบ "ชื่อลูกค้า <ชื่อ>" ก่อนยืนยัน';
  if (missingCategory) return summary(items) + (reviewNote ? "\n\n🔎 " + reviewNote : "") + '\n\nกรุณาตอบ "หมวด <ชื่อหมวด>" ก่อนยืนยัน';
  return summary(items) + (reviewNote ? "\n\n🔎 " + reviewNote : "") + "\n\n" + (missingType
    ? 'ประเภทยังไม่ชัด ตอบ "รายรับ" หรือ "รายจ่าย" ก่อน'
    : 'ถ้าถูกต้องตอบ "ยืนยัน"') + '; แก้ได้ด้วย "เปลี่ยนเป็นรายรับ", "เปลี่ยนเป็นรายจ่าย", "แก้หมวด <ชื่อหมวด>", "แก้ยอด <จำนวน>" หรือ "ยกเลิก"';
}

function postback(label: string, text: string) {
  return { type: "postback", label, data: text, displayText: text };
}

function confirmationFlex(items: DraftItem[], reviewNote: string | undefined, origin: string, businessOptions?: string[], categoryOptions?: string[], customerNameOptions?: string[]): LineMessage {
  const first = items[0];
  const needsBusiness = items.some((item) => item.business === "รอเลือกกิจการ");
  const needsCustomerName = items.some((item) => item.business === "หวย" && !item.customerName);
  const needsCategory = items.some((item) => item.business !== "หวย" && item.category === "รอเลือกหมวด");
  const needsType = items.some((item) => !item.type);
  const lotteryOnly = items.every((item) => item.business === "หวย");
  const assetUrl = origin.replace(/\/$/u, "") + "/images/money-flow-chick-banner.png";
  const row = (label: string, value: string) => ({ type: "box", layout: "horizontal", spacing: "md", paddingAll: "sm", contents: [
    { type: "text", text: label, size: "sm", weight: "bold", color: "#57290F", flex: 2 },
    { type: "text", text: value, size: "sm", color: "#4A3A31", flex: 5, wrap: true },
  ] });
  const button = (label: string, data: string, color: string, style: "primary" | "secondary" = "secondary") => ({
    type: "button", style, height: "sm", color, flex: 1, action: postback(label, data),
  });
  const buttonRow = (left: Record<string, unknown>, right: Record<string, unknown>) => ({ type: "box", layout: "horizontal", spacing: "sm", contents: [left, right] });
  const footerButtons = needsBusiness
    ? (businessOptions?.length ? businessOptions : [...businesses]).slice(0, 12).map((name) => button(name, `กิจการ ${name}`, "#FFF3CE"))
    : needsCustomerName
      ? (customerNameOptions?.length
          ? [...customerNameOptions.slice(0, 11).map((name) => button(name, `ชื่อลูกค้า ${name}`, "#FFF3CE")), button("อื่นๆ โปรดระบุเอง", "ลูกค้าอื่น", "#FFF3CE")]
          : [button("ระบุชื่อลูกค้า", "ลูกค้าอื่น", "#FFF3CE")])
      : needsCategory
      ? (categoryOptions?.length
          ? [...categoryOptions.slice(0, 11).map((name) => button(name, `หมวด ${name}`, "#FFF3CE")), button("อื่นๆ โปรดระบุเอง", "หมวดอื่น", "#FFF3CE")]
          : [button("เพิ่มหมวดใหม่", "หมวดใหม่", "#FFF3CE")])
      : needsType
        ? [
            buttonRow(button("เลือกเป็นรายรับ", "รายรับ", "#54BD75", "primary"), button("เลือกเป็นรายจ่าย", "รายจ่าย", "#FA7462", "primary")),
            buttonRow(button(lotteryOnly ? "ชื่อลูกค้า" : "เปลี่ยนหมวด", lotteryOnly ? "แก้ชื่อลูกค้า" : "แก้หมวด", "#FFF3CE"), button("เปลี่ยนกิจการ", "แก้กิจการ", "#FFF3CE")),
            buttonRow(button("แก้ยอด", "แก้ยอด", "#FFF3CE"), button("ยกเลิก", "ยกเลิก", "#FFCBD0")),
          ]
      : [
          button("ยืนยันและบันทึก", "ยืนยัน", "#FFDC43", "primary"),
          buttonRow(button(lotteryOnly ? "เปลี่ยนชื่อลูกค้า" : "เปลี่ยนหมวด", lotteryOnly ? "แก้ชื่อลูกค้า" : "แก้หมวด", "#FFF3CE"), button(first.type === "INCOME" ? "เปลี่ยนเป็นรายจ่าย" : "เปลี่ยนเป็นรายรับ", first.type === "INCOME" ? "เปลี่ยนเป็นรายจ่าย" : "เปลี่ยนเป็นรายรับ", "#FFF3CE")),
          buttonRow(button("เปลี่ยนกิจการ", "แก้กิจการ", "#FFF3CE"), button("แก้ยอด", "แก้ยอด", "#FFF3CE")),
          button("ยกเลิก", "ยกเลิก", "#FFCBD0"),
        ];
  const typeText = first.type === "INCOME" ? "รายรับ" : first.type === "EXPENSE" ? "รายจ่าย" : "เลือกประเภทรายการ";
  const bodyContents: Record<string, unknown>[] = [
    { type: "text", text: "Money Flow", size: "lg", weight: "bold", color: "#57290F" },
    { type: "text", text: "ตรวจสอบก่อนบันทึก", size: "xs", color: "#8B5E24", margin: "xs" },
    { type: "separator", color: "#F2E4C4", margin: "md" },
    { type: "box", layout: "horizontal", flex: 0, contents: [{ type: "box", layout: "horizontal", backgroundColor: first.type === "INCOME" ? "#54BD75" : "#FA7462", cornerRadius: "xl", paddingStart: "md", paddingEnd: "md", paddingTop: "xs", paddingBottom: "xs", contents: [{ type: "text", text: typeText, size: "sm", weight: "bold", color: "#FFFFFF", align: "center" }] }] },
    { type: "text", text: `${first.date} · ${first.time}`, size: "xs", color: "#737373", margin: "md", wrap: true },
    { type: "box", layout: "horizontal", alignItems: "center", spacing: "sm", margin: "md", paddingBottom: "md", contents: [
      { type: "text", text: "🍚", size: "xxl", flex: 0 },
      { type: "text", text: first.business === "หวย" ? first.customerName || "รอระบุชื่อลูกค้า" : first.category, size: "lg", weight: "bold", color: "#57290F", flex: 1, wrap: true },
      { type: "text", text: `฿${formatAmount(first.amount)}`, size: "xl", weight: "bold", color: "#57290F", align: "end", flex: 0, wrap: true },
    ] },
    { type: "separator", color: "#DFC5B4" },
    row("กิจการ", first.business),
    row("บัญชี", first.account),
  ];
  if (items.length > 1) bodyContents.splice(1, 0, { type: "text", text: `รวม ${items.length} รายการ`, size: "xs", color: "#737373", margin: "sm" });
  if (reviewNote) bodyContents.push({ type: "text", text: `🔎 ${reviewNote}`, size: "xs", color: "#8B5E24", wrap: true, margin: "md" });
  return {
    type: "flex",
    altText: `ตรวจสอบ${typeText} ${first.category} ${formatAmount(first.amount)} บาท ก่อนบันทึก`,
    contents: {
      type: "bubble", size: "mega", styles: { body: { backgroundColor: "#FFFFFF" }, footer: { backgroundColor: "#FFFFFF" } },
      hero: { type: "image", url: assetUrl, size: "full", aspectRatio: "3:1", aspectMode: "cover" },
      body: { type: "box", layout: "vertical", paddingAll: "lg", spacing: "none", contents: bodyContents },
      footer: { type: "box", layout: "vertical", spacing: "sm", paddingStart: "lg", paddingEnd: "lg", paddingBottom: "lg", contents: footerButtons },
    },
  };
}

function confirmationMessage(items: DraftItem[], reviewNote: string | undefined, origin?: string, businessOptions?: string[], categoryOptions?: string[], customerNameOptions?: string[]): string | LineMessage {
  return origin ? confirmationFlex(items, reviewNote, origin, businessOptions, categoryOptions, customerNameOptions) : confirmationText(items, reviewNote);
}

function choiceFlex(title: string, options: string[], prefix: string): LineMessage {
  return {
    type: "flex", altText: title,
    contents: { type: "bubble", size: "kilo", body: { type: "box", layout: "vertical", spacing: "sm", contents: [
      { type: "text", text: title, weight: "bold", size: "md", color: "#57290F", wrap: true },
      ...options.slice(0, 12).map((option) => ({ type: "button", style: "secondary", height: "sm", color: "#FFF3CE", action: postback(option, option === "อื่นๆ โปรดระบุเอง" ? prefix === "ชื่อลูกค้า" ? "ลูกค้าอื่น" : "หมวดอื่น" : `${prefix} ${option}`) })),
    ] } },
  };
}

async function reply(replyToken: string, message: string | LineMessage) {
  const token = (await readLineConfig()).accessToken;
  if (!token) throw new Error("LINE Channel Access Token is not configured");
  const response = await fetch("https://api.line.me/v2/bot/message/reply", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ replyToken, messages: [typeof message === "string" ? { type: "text", text: message.slice(0, 4900) } : message] }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("LINE reply failed with status " + response.status);
}

async function bindLineUser(lineUserId: string, code: string, replyToken: string) {
  const db = await getDb();
  const codes = db.collection<LinkCode>("line-link-codes");
  const codeId = lineCodeHash(code);
  const consumed = await codes.findOne({ _id: codeId, expiresAt: { $gt: new Date() } });
  if (!consumed) {
    await reply(replyToken, "รหัสผูกบัญชีไม่ถูกต้องหรือหมดอายุแล้ว กลับไปสร้างรหัสใหม่ใน MoneyFlow ได้ครับ");
    return;
  }
  const used = await codes.deleteOne({ _id: codeId, expiresAt: { $gt: new Date() } });
  if (!used.deletedCount) return reply(replyToken, "รหัสนี้ถูกใช้งานไปแล้ว กรุณาสร้างรหัสใหม่ใน MoneyFlow ครับ");

  const links = db.collection<LineUserLink>("line-user-links");
  await links.createIndex({ appUserId: 1 }, { unique: true });
  const [lineOwner, appOwner] = await Promise.all([
    links.findOne({ _id: lineUserId }),
    links.findOne({ appUserId: consumed.appUserId }),
  ]);
  if ((lineOwner && lineOwner.appUserId !== consumed.appUserId) || (appOwner && appOwner._id !== lineUserId)) {
    await reply(replyToken, "บัญชี LINE หรือบัญชี MoneyFlow นี้ผูกกับอีกบัญชีอยู่แล้ว กรุณายกเลิกการผูกเดิมก่อน");
    return;
  }

  await links.updateOne({ _id: lineUserId }, { $set: {
    appUserId: consumed.appUserId,
    appUserName: consumed.appUserName,
    appUsername: consumed.appUsername,
    appRole: consumed.appRole,
    linkedAt: new Date(),
  } }, { upsert: true });
  await db.collection<PendingDraft>("line-pending-transactions").deleteOne({ _id: lineUserId });
  await reply(replyToken, "ผูก LINE กับบัญชี MoneyFlow ของ " + consumed.appUserName + " แล้ว รายการที่ยืนยันจาก LINE จะลงบัญชีรวมและแสดงชื่อผู้บันทึกครับ");
}

async function savePending(lineUserId: string, user: LineUserLink, items: DraftItem[], extra?: { reviewNote?: string; businessOptions?: string[]; businessCategoryOptions?: Record<string, string[]>; categoryOptions?: string[]; customerNameOptions?: string[]; awaitingCustomerName?: boolean; awaitingCustomCategory?: boolean; slipFingerprint?: string }) {
  const db = await getDb();
  const pendingId = randomBytes(12).toString("hex");
  const update: { $set: Record<string, unknown>; $unset?: Record<string, ""> } = { $set: {
    pendingId,
    appUserId: user.appUserId,
    recordedBy: user.appUserName,
    items,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 30 * 60_000),
    ...(extra ?? {}),
  } };
  if (!extra) update.$unset = { reviewNote: "", businessOptions: "", businessCategoryOptions: "", categoryOptions: "", customerNameOptions: "", awaitingCustomerName: "", awaitingCustomCategory: "", slipFingerprint: "" };
  await db.collection<PendingDraft>("line-pending-transactions").updateOne({ _id: lineUserId }, update, { upsert: true });
}

const pendingMetadata = (pending: PendingDraft) => ({
  ...(pending.reviewNote ? { reviewNote: pending.reviewNote } : {}),
  ...(pending.businessOptions ? { businessOptions: pending.businessOptions } : {}),
  ...(pending.businessCategoryOptions ? { businessCategoryOptions: pending.businessCategoryOptions } : {}),
  ...(pending.categoryOptions ? { categoryOptions: pending.categoryOptions } : {}),
  ...(pending.customerNameOptions ? { customerNameOptions: pending.customerNameOptions } : {}),
  ...(pending.awaitingCustomerName ? { awaitingCustomerName: true } : {}),
  ...(pending.awaitingCustomCategory ? { awaitingCustomCategory: true } : {}),
  ...(pending.slipFingerprint ? { slipFingerprint: pending.slipFingerprint } : {}),
});

async function confirmPending(lineUserId: string, pending: PendingDraft): Promise<"saved" | "missing-type" | "missing-business" | "missing-category" | "missing-customer" | "duplicate"> {
  if (pending.items.some((item) => !item.type)) return "missing-type";
  if (pending.items.some((item) => item.business === "รอเลือกกิจการ")) return "missing-business";
  if (pending.items.some((item) => item.business === "หวย" && !item.customerName)) return "missing-customer";
  if (pending.items.some((item) => item.category === "รอเลือกหมวด")) return "missing-category";
  const transactions = (await getDb()).collection<StoredTransaction>("transactions");
  if (pending.slipFingerprint) {
    await transactions.createIndex({ slipFingerprint: 1 }, { unique: true, sparse: true });
    if (await transactions.findOne({ slipFingerprint: pending.slipFingerprint })) return "duplicate";
  }
  for (let index = 0; index < pending.items.length; index++) {
    const item = pending.items[index];
    const id = "TX-LINE-" + createHash("sha256").update(pending.pendingId + ":" + index).digest("hex").slice(0, 20).toUpperCase();
    const parsed = parse("transactions", item);
    try {
      await transactions.updateOne({ _id: id }, { $setOnInsert: {
        ...parsed,
        _id: id,
        recordedBy: pending.recordedBy,
        recordedByUserId: pending.appUserId,
        source: "LINE",
        ...(pending.slipFingerprint ? { slipFingerprint: pending.slipFingerprint } : {}),
        createdAt: new Date(),
      } }, { upsert: true });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === 11000 && pending.slipFingerprint) return "duplicate";
      if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) throw error;
    }
  }
  await (await getDb()).collection<PendingDraft>("line-pending-transactions").deleteOne({ _id: lineUserId, pendingId: pending.pendingId });
  return "saved";
}

async function handleText(lineUserId: string, text: string, replyToken: string, origin?: string) {
  const linkCommand = text.trim().match(/^ผูก(?:บัญชี)?\s+([A-Z0-9]{6,12})$/iu);
  if (linkCommand) return bindLineUser(lineUserId, linkCommand[1], replyToken);

  const db = await getDb();
  const user = await db.collection<LineUserLink>("line-user-links").findOne({ _id: lineUserId });
  if (!user) return reply(replyToken, "ยังไม่รู้ว่าใครส่งข้อความนี้ กรุณาเข้า MoneyFlow > ตั้งค่าระบบ > ผูกผู้ใช้กับ LINE แล้วสร้างรหัสส่งมาที่แชตนี้ก่อนครับ");

  const pendingCollection = db.collection<PendingDraft>("line-pending-transactions");
  let pending = await pendingCollection.findOne({ _id: lineUserId });
  if (pending && pending.expiresAt <= new Date()) {
    await pendingCollection.deleteOne({ _id: lineUserId });
    pending = null;
  }

  const command = text.trim();
  if (pending && /^(?:ยกเลิก|ยกเลิกบันทึก|ไม่บันทึก)$/u.test(command)) {
    await pendingCollection.deleteOne({ _id: lineUserId, pendingId: pending.pendingId });
    return reply(replyToken, "ยกเลิกรายการแล้ว ยังไม่ได้บันทึกลงบัญชีครับ");
  }
  if (pending && /^(?:ยืนยัน|ใช่|ตกลง|บันทึก)$/u.test(command)) {
    const saved = await confirmPending(lineUserId, pending);
    if (saved === "missing-business" || saved === "missing-customer" || saved === "missing-category" || saved === "missing-type") {
      return reply(replyToken, confirmationMessage(pending.items, pending.reviewNote, origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
    }
    if (saved === "duplicate") {
      await pendingCollection.deleteOne({ _id: lineUserId, pendingId: pending.pendingId });
      return reply(replyToken, "พบสลิปนี้ในรายการที่บันทึกแล้ว จึงไม่บันทึกซ้ำครับ");
    }
    return reply(replyToken, "บันทึก " + pending.items.length + " รายการแล้ว ลงโดย " + user.appUserName + " ครับ");
  }
  if (pending && /^(?:แก้ชื่อลูกค้า|เปลี่ยนชื่อลูกค้า)$/u.test(command)) {
    const names = await existingLotteryCustomers();
    return reply(replyToken, names.length ? choiceFlex("เลือกลูกค้า หรือเลือกอื่นๆ", [...names, "อื่นๆ โปรดระบุเอง"], "ชื่อลูกค้า") : confirmationMessage(pending.items, 'ยังไม่มีชื่อลูกค้าที่เคยใช้ พิมพ์ "ชื่อลูกค้า <ชื่อ>" เพื่อระบุชื่อใหม่ครับ', origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
  }
  if (pending && /^ลูกค้าอื่น$/u.test(command)) {
    await savePending(lineUserId, user, pending.items, { ...pendingMetadata(pending), awaitingCustomerName: true, reviewNote: "พิมพ์ชื่อลูกค้าใหม่ได้เลยครับ" });
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }
  if (pending && /^(?:หมวดใหม่|หมวดอื่น)$/u.test(command)) {
    await savePending(lineUserId, user, pending.items, { ...pendingMetadata(pending), awaitingCustomCategory: true, reviewNote: 'พิมพ์ชื่อหมวดใหม่ เช่น "หมวด ค่าเดินทาง" ครับ' });
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }
  const customerNameChange = pending && command.match(/^ชื่อลูกค้า\s+(.+)$/u);
  if (pending && customerNameChange) {
    const name = customerNameChange[1].trim();
    if (name.length > 100) return reply(replyToken, confirmationMessage(pending.items, 'ชื่อลูกค้าต้องไม่เกิน 100 ตัวอักษร ลองพิมพ์ชื่อใหม่ครับ', origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
    const items = pending.items.map((item) => item.business === "หวย" ? { ...item, customerName: name, category: "" } : item);
    if (!items.some((item) => item.business === "หวย")) return reply(replyToken, confirmationMessage(pending.items, "คำสั่งชื่อลูกค้านี้ใช้กับกิจการหวยครับ", origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
    await savePending(lineUserId, user, items, { ...pendingMetadata(pending), awaitingCustomerName: false, reviewNote: `เลือกลูกค้า ${name}` });
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }
  if (pending && /^(?:แก้หมวด|เปลี่ยนหมวด)$/u.test(command)) {
    if (pending.items.some((item) => item.business === "หวย")) {
      const names = await existingLotteryCustomers();
      return reply(replyToken, names.length ? choiceFlex("เลือกลูกค้า หรือเลือกอื่นๆ", [...names, "อื่นๆ โปรดระบุเอง"], "ชื่อลูกค้า") : confirmationMessage(pending.items, 'กิจการหวยใช้ชื่อลูกค้าแทนหมวด พิมพ์ "ชื่อลูกค้า <ชื่อ>" ครับ', origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
    }
    const configured = pending.businessCategoryOptions?.[pending.items[0]?.business] ?? [];
    const categories = pending.categoryOptions?.length ? pending.categoryOptions : configured.length ? configured : await existingCategories(pending.items[0]?.business);
    if (!categories.length) return reply(replyToken, confirmationMessage(pending.items, "กดเพิ่มหมวดใหม่ แล้วพิมพ์ชื่อหมวดที่ต้องการครับ", origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
    return reply(replyToken, choiceFlex("เลือกหมวด หรือเลือกอื่นๆ", [...categories.slice(0, 11), "อื่นๆ โปรดระบุเอง"], "หมวด"));
  }
  if (pending && /^(?:แก้กิจการ|เปลี่ยนกิจการ)$/u.test(command)) return reply(replyToken, choiceFlex("เลือกกิจการ", [...businesses], "กิจการ"));
  if (pending && /^แก้ยอด$/u.test(command)) return reply(replyToken, confirmationMessage(pending.items, 'พิมพ์ยอดใหม่ เช่น "แก้ยอด 350" ครับ', origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
  if (pending && /^(?:รายรับ|เป็นรายรับ|เปลี่ยนเป็นรายรับ|แก้เป็นรายรับ)$/u.test(command)) {
    const items = pending.items.map((item) => ({ ...item, type: "INCOME" as const }));
    await savePending(lineUserId, user, items, pendingMetadata(pending));
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }
  if (pending && /^(?:รายจ่าย|เป็นรายจ่าย|เปลี่ยนเป็นรายจ่าย|แก้เป็นรายจ่าย)$/u.test(command)) {
    const items = pending.items.map((item) => ({ ...item, type: "EXPENSE" as const }));
    await savePending(lineUserId, user, items, pendingMetadata(pending));
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }
  const itemTypeChange = pending && command.match(/^แก้รายการ\s*(\d+)\s*(?:เป็น\s*)?(รายรับ|รายจ่าย)$/u);
  if (pending && itemTypeChange) {
    const index = Number(itemTypeChange[1]) - 1;
    if (index < 0 || index >= pending.items.length) return reply(replyToken, "ไม่พบเลขรายการนั้นครับ");
    const type: TransactionType = itemTypeChange[2] === "รายรับ" ? "INCOME" : "EXPENSE";
    const items = pending.items.map((item, itemIndex) => itemIndex === index ? { ...item, type } : item);
    await savePending(lineUserId, user, items, pendingMetadata(pending));
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }
  const directBusiness = pending ? command.match(/^กิจการ\s+(.+)$/u) : null;
  if (pending && directBusiness) {
    const allowed = pending.items.some((item) => item.business === "รอเลือกกิจการ") ? pending.businessOptions ?? [] : [...businesses];
    const selected = allowed.find((business) => norm(business) === norm(directBusiness[1].trim()));
    if (!selected) return reply(replyToken, confirmationMessage(pending.items, "กิจการที่เลือกได้: " + allowed.join(", "), origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
    const configuredCategories = pending.businessCategoryOptions?.[selected] ?? [];
    const categories = selected === "หวย" ? [] : configuredCategories.length ? configuredCategories : await existingCategories(selected);
    const category = selected === "หวย" ? "" : "รอเลือกหมวด";
    const customerNameOptions = selected === "หวย" ? await existingLotteryCustomers() : undefined;
    const items = pending.items.map((item) => ({ ...item, business: selected, category, customerName: selected === "หวย" ? "" : undefined }));
    const reviewNote = selected === "หวย"
      ? customerNameOptions?.length ? "เลือกลูกค้าจากชื่อที่เคยใช้ หรือเลือกอื่นๆ เพื่อระบุชื่อใหม่" : 'ยังไม่มีชื่อที่เคยใช้ กด “ระบุชื่อลูกค้า” แล้วพิมพ์ชื่อได้เลย เช่น “จู”'
      : category === "รอเลือกหมวด"
      ? categories.length
        ? `เลือกหมวดของกิจการ ${selected} หรือเลือก “อื่นๆ โปรดระบุเอง”`
        : `กิจการ ${selected} ยังไม่มีหมวด กรุณาพิมพ์ "หมวด <ชื่อหมวด>" เช่น "หมวด ซื้อหวย"`
      : `เลือกกิจการ ${selected}`;
    await savePending(lineUserId, user, items, { reviewNote, businessOptions: [], businessCategoryOptions: pending.businessCategoryOptions ?? {}, categoryOptions: category === "รอเลือกหมวด" ? categories : [], ...(customerNameOptions ? { customerNameOptions } : {}), ...(pending.slipFingerprint ? { slipFingerprint: pending.slipFingerprint } : {}) });
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }
  const directCategory = pending ? command.match(/^หมวด\s+(.+)$/u) : null;
  if (pending && directCategory) {
    const requested = directCategory[1].trim();
    const configuredCategories = pending.businessCategoryOptions?.[pending.items[0]?.business] ?? [];
    const allowedCategories = pending.categoryOptions?.length ? pending.categoryOptions : configuredCategories.length ? configuredCategories : await existingCategories(pending.items[0]?.business);
    const selected = allowedCategories.find((category) => norm(category) === norm(requested))
      ?? (pending.awaitingCustomCategory || (pending.items.some((item) => item.category === "รอเลือกหมวด") && !allowedCategories.length) ? requested : undefined);
    if (!selected) return reply(replyToken, allowedCategories.length
      ? choiceFlex("เลือกหมวดที่ตั้งไว้ หรือเลือกอื่นๆ", [...allowedCategories.slice(0, 11), "อื่นๆ โปรดระบุเอง"], "หมวด")
      : confirmationMessage(pending.items, 'กด “เพิ่มหมวดใหม่” แล้วพิมพ์ชื่อหมวดครับ', origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
    const items = pending.items.map((item) => ({ ...item, category: selected }));
    await savePending(lineUserId, user, items, { ...pendingMetadata(pending), awaitingCustomCategory: false, reviewNote: `เลือกหมวด ${selected}` });
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }  const categoryChange = pending && command.match(/^(?:แก้|เปลี่ยน)(?:หมวด|หมวดหมู่)(?:เป็น)?\s*[:：]?\s*(.+)$/u);
  if (pending && categoryChange) {
    const items = pending.items.map((item) => ({ ...item, category: categoryChange[1].trim() }));
    await savePending(lineUserId, user, items, pendingMetadata(pending));
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }
  const amountChange = pending && command.match(/^แก้ยอด\s*([\d,]+(?:\.\d{1,2})?)$/u);
  if (pending && amountChange && pending.items.length === 1) {
    const amount = Number(amountChange[1].replace(/,/g, ""));
    const items = [{ ...pending.items[0], amount }];
    await savePending(lineUserId, user, items, pendingMetadata(pending));
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }
  const itemAmountChange = pending && command.match(/^แก้รายการ\s*(\d+)\s*ยอด\s*([\d,]+(?:\.\d{1,2})?)$/u);
  if (pending && itemAmountChange) {
    const index = Number(itemAmountChange[1]) - 1;
    if (index < 0 || index >= pending.items.length) return reply(replyToken, "ไม่พบเลขรายการนั้นครับ");
    const amount = Number(itemAmountChange[2].replace(/,/g, ""));
    const items = pending.items.map((item, itemIndex) => itemIndex === index ? { ...item, amount } : item);
    await savePending(lineUserId, user, items, pendingMetadata(pending));
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }

  const hasLotteryItem = pending?.items.some((item) => item.business === "หวย");
  // While a lottery draft is pending, accept a bare name at any point in the
  // review flow. LINE users may type a new name without first tapping the
  // “other name” button, including short names such as “จู”.
  if (pending && hasLotteryItem && command.length > 0) {
    const name = command.trim();
    if (name.length > 100) return reply(replyToken, confirmationMessage(pending.items, "ชื่อลูกค้าต้องไม่เกิน 100 ตัวอักษร ลองพิมพ์ชื่อใหม่ครับ", origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
    const items = pending.items.map((item) => item.business === "หวย" ? { ...item, customerName: name, category: "" } : item);
    await savePending(lineUserId, user, items, { ...pendingMetadata(pending), awaitingCustomerName: false, reviewNote: `เลือกลูกค้า ${name}` });
    const updated = await pendingCollection.findOne({ _id: lineUserId });
    if (updated) return reply(replyToken, confirmationMessage(updated.items, updated.reviewNote, origin, updated.businessOptions, updated.categoryOptions, updated.customerNameOptions));
  }

  if (pending) return reply(replyToken, confirmationMessage(pending.items, pending.reviewNote, origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
  const items = await parseMessage(text);
  if (!items.length) {
    return reply(replyToken, 'ส่งชื่อรายการพร้อมจำนวนเงิน เช่น "รายจ่าย ค่ายาง 500" หรือ "พี่บีจ่ายหวย 5000" ครับ');
  }
  const customerNameOptions = items.some((item) => item.business === "หวย") ? await existingLotteryCustomers() : undefined;
  const reviewNote = customerNameOptions
    ? customerNameOptions.length ? "เลือกลูกค้าจากชื่อที่เคยใช้ หรือเลือกอื่นๆ เพื่อระบุชื่อใหม่" : 'ยังไม่มีชื่อที่เคยใช้ กด “ระบุชื่อลูกค้า” แล้วพิมพ์ชื่อได้เลย เช่น “จู”'
    : undefined;
  await savePending(lineUserId, user, items, customerNameOptions ? { customerNameOptions, reviewNote } : undefined);
  return reply(replyToken, confirmationMessage(items, reviewNote, origin, undefined, undefined, customerNameOptions));
}

export async function processLineEvent(event: LineEvent, origin?: string) {
  if (!event.replyToken || event.source?.type !== "user" || !event.source.userId) return;
  const lineUserId = event.source.userId;
  if (event.type === "follow") {
    await reply(event.replyToken, "ยินดีต้อนรับครับ หากต้องการให้ระบบรู้ว่าใครเป็นผู้บันทึก ให้ผูก LINE จากหน้า MoneyFlow ก่อน");
    return;
  }
  if (event.type === "postback" && typeof event.postback?.data === "string") {
    await handleText(lineUserId, event.postback.data, event.replyToken, origin);
    return;
  }
  if (event.type !== "message") return;
  if (event.message?.type === "image" && typeof event.message.id === "string") {
    await handleSlipImage(lineUserId, event.message.id, event.replyToken, origin);
    return;
  }
  if (event.message?.type !== "text" || typeof event.message.text !== "string") {
    const pending = await (await getDb()).collection<PendingDraft>("line-pending-transactions").findOne({ _id: lineUserId, expiresAt: { $gt: new Date() } });
    if (pending) return reply(event.replyToken, confirmationMessage(pending.items, pending.reviewNote, origin, pending.businessOptions, pending.categoryOptions, pending.customerNameOptions));
    await reply(event.replyToken, "ส่งข้อความบันทึกรายการหรือภาพสลิปโอนเงินที่ชัดเจนได้ครับ");
    return;
  }
  await handleText(lineUserId, event.message.text, event.replyToken, origin);
}

export async function claimLineEvent(event: LineEvent) {
  const db = await getDb();
  const id = event.webhookEventId ?? createHash("sha256").update(JSON.stringify(event)).digest("hex");
  const events = db.collection<{ _id: string; expiresAt: Date; createdAt: Date }>("line-webhook-events");
  await events.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  const result = await events.updateOne({ _id: id }, { $setOnInsert: { createdAt: new Date(), expiresAt: new Date(Date.now() + 30 * 86_400_000) } }, { upsert: true });
  return { id, claimed: result.upsertedCount === 1, collection: events };
}
