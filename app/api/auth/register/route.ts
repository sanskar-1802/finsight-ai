import { jsonError } from "@/lib/api";
import { rateLimit } from "@/lib/rateLimit";
import { registerUser } from "@/lib/services/account.service";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`register:${ip}`, 5).ok) return jsonError(429, "Too many sign-up attempts. Try again in a minute.");
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "Request body must be JSON");
  }
  const result = await registerUser(body);
  if (!result.ok) return jsonError(result.status, result.error, result.fieldErrors);
  return Response.json({ id: result.user.id, name: result.user.name, email: result.user.email }, { status: 201 });
}
