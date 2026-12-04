import { z } from "zod";
import { jsonError } from "@/lib/api";
import { withId } from "@/lib/routeParams";
import { assessLatest, saveRecord } from "@/lib/services/financial.service";
import { financialFieldsSchema } from "@/lib/validations/schemas";

const body = z.object({
  periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}/),
  periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}/),
  fields: financialFieldsSchema,
});

/** The user has reviewed the extracted values: save them as a record and score it. */
export const POST = withId(async (ctx, id, req) => {
  const doc = await ctx.repo.getDocument(ctx.profile.id, id);
  if (!doc) return jsonError(404, "Document not found");
  if (doc.status === "confirmed") return jsonError(409, "This document was already confirmed");
  if (doc.status !== "review") return jsonError(409, "This document has no values to confirm");
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(422, "Some values are not valid", parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
  }
  const record = await saveRecord(ctx, { ...parsed.data, source: "document" });
  const fields = parsed.data.fields as Record<string, number | null>;
  await ctx.repo.updateDocument(ctx.profile.id, id, {
    status: "confirmed",
    recordId: record.id,
    extractedFields: doc.extractedFields.map((f) => ({ ...f, value: fields[f.field] ?? null, confirmed: true })),
  });
  const result = await assessLatest(ctx, record.id);
  return Response.json({ recordId: record.id, assessmentId: result?.assessment.id ?? null }, { status: 201 });
});
