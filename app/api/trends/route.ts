import { jsonError, withContext } from "@/lib/api";
import { trendsFor } from "@/lib/services/trendsFor";
import { trendRangeSchema } from "@/lib/validations/schemas";

export const GET = withContext(
  async (ctx, req) => {
    const range = trendRangeSchema.safeParse(new URL(req.url).searchParams.get("range") ?? "12m");
    if (!range.success) return jsonError(422, "range must be 3m, 6m, 12m or 3y");
    return Response.json(await trendsFor(ctx, range.data));
  },
  { needsProfile: true },
);
