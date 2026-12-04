import { withContext } from "@/lib/api";

export const GET = withContext(
  async (ctx) => Response.json({ records: await ctx.repo.listRecords(ctx.profile.id) }),
  { needsProfile: true },
);
