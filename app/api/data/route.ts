import { requireUser } from "@/lib/server/auth";
import { handle } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { collections } from "@/lib/server/schema";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async () => {
    const user = await requireUser();
    const db = await getDb();
    const entries = await Promise.all(
      collections.map(async (name) => {
        const rows = await db.collection(name).find().sort({ createdAt: -1, _id: -1 }).toArray();
        return [name, rows.map(({ _id, createdAt: _, ...row }) => ({ ...row, id: String(_id) }))] as const;
      }),
    );
    return { ...Object.fromEntries(entries), user };
  });
}
