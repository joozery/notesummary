import { endSession } from "@/lib/server/auth";
import { handle, requireJson } from "@/lib/server/api";

export function POST(request: Request) {
  return handle(async () => {
    requireJson(request);
    await endSession();
  });
}
