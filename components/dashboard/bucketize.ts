import { addDays, sumType, type Transaction } from "@/lib/finance";

export type Bucket = { label: string; income: number; expense: number };

/** Daily bars up to 62 days, monthly beyond that. */
export function bucketize(rows: Transaction[], start: string, end: string): Bucket[] {
  const days: string[] = [];
  for (let day = start; day <= end && days.length < 1500; day = addDays(day, 1)) days.push(day);
  const monthly = days.length > 62;
  const labels = monthly ? [...new Set(days.map((d) => d.slice(0, 7)))] : days;
  return labels.map((label) => {
    const inside = rows.filter((r) => r.date.startsWith(label));
    return { label, income: sumType(inside, "INCOME"), expense: sumType(inside, "EXPENSE") };
  });
}
