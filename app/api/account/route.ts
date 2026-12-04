import { jsonError, withContext } from "@/lib/api";

/** Export everything stored for this account as JSON. */
export const GET = withContext(async (ctx) => {
  const smeId = ctx.profile?.id;
  const [records, assessments, documents, reports] = smeId
    ? await Promise.all([
        ctx.repo.listRecords(smeId),
        ctx.repo.listAssessments(smeId),
        ctx.repo.listDocuments(smeId),
        ctx.repo.listReports(smeId),
      ])
    : [[], [], [], []];
  const recommendations = smeId
    ? (await Promise.all(assessments.map((a) => ctx.repo.listRecommendations(smeId, a.id)))).flat()
    : [];
  const { passwordHash: _hash, ...user } = ctx.user;
  const body = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      user,
      profile: ctx.profile,
      financialRecords: records,
      assessments,
      recommendations,
      documents: documents.map(({ ocrText: _t, ...d }) => d),
      reports,
    },
    null,
    2,
  );
  return new Response(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="finsight-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
});

/** Delete the account and every record that belongs to it. */
export const DELETE = withContext(async (ctx, req) => {
  const body = (await req.json().catch(() => null)) as { confirm?: string } | null;
  if (body?.confirm !== "DELETE") return jsonError(422, "Type DELETE to confirm");
  if (ctx.isDemo) return jsonError(403, "The demo account cannot be deleted. It resets when the server restarts.");
  await ctx.repo.deleteUserAndData(ctx.userId);
  return Response.json({ deleted: true });
});
