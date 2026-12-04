import type { z } from "zod";
import { apiContext, type AppContext } from "@/lib/context";
import { rateLimit } from "@/lib/rateLimit";
import type { SmeProfile } from "@/lib/types";

/** Consistent JSON errors for route handlers. */
export function jsonError(status: number, error: string, details?: unknown) {
  return Response.json({ error, ...(details ? { details } : {}) }, { status });
}

type Handler<C> = (ctx: C, req: Request) => Promise<Response>;

/** Wrap a handler: session required, optional profile required, errors turned into JSON. */
export function withContext(handler: Handler<AppContext>): (req: Request) => Promise<Response>;
export function withContext(
  handler: Handler<AppContext & { profile: SmeProfile }>,
  opts: { needsProfile: true; rateLimitKey?: string },
): (req: Request) => Promise<Response>;
export function withContext(
  handler: Handler<AppContext & { profile: SmeProfile }>,
  opts?: { needsProfile?: boolean; rateLimitKey?: string },
) {
  return async (req: Request) => {
    try {
      const ctx = await apiContext();
      if (!ctx) return jsonError(401, "Sign in required");
      if (opts?.needsProfile && !ctx.profile) return jsonError(409, "Complete your business profile first");
      if (opts?.rateLimitKey) {
        const limited = rateLimit(`${opts.rateLimitKey}:${ctx.userId}`);
        if (!limited.ok) {
          return Response.json(
            { error: "Too many requests. Try again in a minute." },
            { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
          );
        }
      }
      return await handler(ctx as AppContext & { profile: SmeProfile }, req);
    } catch (error) {
      console.error("[api]", req.method, new URL(req.url).pathname, error);
      return jsonError(500, "Something went wrong. Please try again.");
    }
  };
}

export async function parseJson<T>(req: Request, schema: z.ZodType<T>):
  Promise<{ data: T; error?: undefined } | { data?: undefined; error: Response }> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { error: jsonError(400, "Request body must be JSON") };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      error: jsonError(422, "Some values are not valid", parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))),
    };
  }
  return { data: parsed.data };
}
