import type { AppContext } from "@/lib/context";
import { apiContext } from "@/lib/context";
import { jsonError } from "@/lib/api";
import type { SmeProfile } from "@/lib/types";

type Ctx = AppContext & { profile: SmeProfile };
type Params = { params: Promise<{ id: string }> };

/** Route handler with an [id] segment, session and profile required. */
export function withId(handler: (ctx: Ctx, id: string, req: Request) => Promise<Response>) {
  return async (req: Request, { params }: Params) => {
    try {
      const ctx = await apiContext();
      if (!ctx) return jsonError(401, "Sign in required");
      if (!ctx.profile) return jsonError(409, "Complete your business profile first");
      const { id } = await params;
      if (!id || id.length > 64) return jsonError(400, "Invalid id");
      return await handler(ctx as Ctx, id, req);
    } catch (error) {
      console.error("[api]", req.method, new URL(req.url).pathname, error);
      return jsonError(500, "Something went wrong. Please try again.");
    }
  };
}
