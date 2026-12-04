import { parseJson, withContext } from "@/lib/api";
import { profileSchema } from "@/lib/validations/schemas";

export const GET = withContext(async (ctx) => Response.json({ profile: ctx.profile }));

export const PUT = withContext(async (ctx, req) => {
  const { data, error } = await parseJson(req, profileSchema);
  if (error) return error;
  const profile = await ctx.repo.upsertProfile(ctx.userId, data);
  return Response.json({ profile });
});
