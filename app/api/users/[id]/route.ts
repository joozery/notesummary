import { requireUser, sessions, users } from "@/lib/server/auth";
import { handle, requireJson } from "@/lib/server/api";
import { BadRequest } from "@/lib/server/schema";

export function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireUser("ADMIN");
    requireJson(request);
    const { id } = await params;
    // Blocking self-deletion also guarantees at least one administrator remains.
    if (id === admin.id) throw new BadRequest("ลบบัญชีของตัวเองไม่ได้");
    await (await users()).deleteOne({ _id: id });
    await (await sessions()).deleteMany({ userId: id });
  });
}
