import { currentUser, users } from "@/lib/server/auth";
import { handle } from "@/lib/server/api";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async () => {
    const user = await currentUser();
    if (user) return { user };
    const needsSetup = (await (await users()).countDocuments()) === 0;
    return { user: null, needsSetup, needsCode: needsSetup && Boolean(process.env.SETUP_CODE) };
  });
}
