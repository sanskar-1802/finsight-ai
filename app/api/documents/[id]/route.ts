import { jsonError } from "@/lib/api";
import { withId } from "@/lib/routeParams";

export const GET = withId(async (ctx, id) => {
  const doc = await ctx.repo.getDocument(ctx.profile.id, id);
  if (!doc) return jsonError(404, "Document not found");
  // OCR text stays on the server; the client only needs the fields.
  const { ocrText: _ocr, ...rest } = doc;
  return Response.json({ document: rest });
});
