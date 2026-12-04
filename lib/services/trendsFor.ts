import type { AppContext } from "@/lib/context";
import type { SmeProfile } from "@/lib/types";
import type { TrendRange } from "@/lib/validations/schemas";
import { demoTrends, recordTrends, type TrendData } from "./trend.service";

export async function trendsFor(ctx: AppContext & { profile: SmeProfile }, range: TrendRange): Promise<TrendData> {
  if (ctx.isDemo) return demoTrends(range);
  return recordTrends(await ctx.repo.listRecords(ctx.profile.id), range);
}
