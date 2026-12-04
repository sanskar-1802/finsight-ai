import { z } from "zod";
import { jsonError, parseJson, withContext } from "@/lib/api";
import { accountSchema, preferencesSchema } from "@/lib/validations/schemas";

const body = z.object({
  account: accountSchema.optional(),
  preferences: preferencesSchema.optional(),
});

export const PATCH = withContext(async (ctx, req) => {
  const { data, error } = await parseJson(req, body);
  if (error) return error;
  if (ctx.isDemo && data.account) return jsonError(403, "The demo account name cannot be changed");
  const user = await ctx.repo.updateUser(ctx.userId, {
    ...(data.account ? { name: data.account.name } : {}),
    ...(data.preferences ? { preferences: { ...ctx.user.preferences, ...data.preferences } } : {}),
  });
  if (!user) return jsonError(404, "Account not found");
  return Response.json({ name: user.name, preferences: user.preferences });
});
