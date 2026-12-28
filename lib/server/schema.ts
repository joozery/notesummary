import "server-only";
import { businesses, cycles } from "@/lib/finance";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
export class BadRequest extends HttpError {
  constructor(message: string) {
    super(400, message);
  }
}

type Rule = (value: unknown, field: string) => unknown;
const fail = (field: string): never => { throw new BadRequest(`ข้อมูลไม่ถูกต้อง: ${field}`); };

const text = (required = true): Rule => (v, f) => (typeof v === "string" && v.length <= 500 && (!required || v.trim()) ? v.trim() : fail(f));
const num = (min: number, max = 1e12): Rule => (v, f) => (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : fail(f));
const date: Rule = (v, f) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : fail(f));
const optionalTime: Rule = (v, f) => (v === undefined || v === "" ? "" : typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : fail(f));
const optionalText: Rule = (v, f) => (v === undefined ? undefined : text(false)(v, f));
const oneOf = (options: readonly string[]): Rule => (v, f) => (typeof v === "string" && options.includes(v) ? v : fail(f));

/** Only listed fields reach the database. */
export const schemas = {
  loans: { customer: text(), phone: text(), principal: num(1), interestRate: num(0, 1000), installments: num(1, 10000), paid: num(0), dueDate: date, cycle: oneOf(cycles), status: oneOf(["ACTIVE"]), responsible: text() },
  transactions: { date, time: optionalTime, type: oneOf(["INCOME", "EXPENSE", "TRANSFER"]), business: oneOf(businesses), category: text(), customerName: optionalText, amount: num(0), account: text(), note: text() },
  customers: { name: text(), email: text(false), phone: text() },
  schedules: { customer: text(), amount: num(1), dueDate: date },
  records: { module: text(), name: text(), amount: num(0), date, note: text(false) },
} satisfies Record<string, Record<string, Rule>>;

export type Collection = keyof typeof schemas;
export const collections = Object.keys(schemas) as Collection[];

export function parse(collection: Collection, body: unknown) {
  if (!body || typeof body !== "object") fail("body");
  const values = body as Record<string, unknown>;
  return Object.fromEntries(Object.entries(schemas[collection]).map(([field, rule]) => {
    if (collection === "transactions" && field === "category" && values.business === "หวย" && (values.category === undefined || values.category === "")) return [field, ""];
    return [field, rule(values[field], field)];
  }));
}
