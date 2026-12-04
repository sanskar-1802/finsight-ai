import { jsonError, withContext } from "@/lib/api";
import {
  contentMatches,
  extractDocument,
  fileTypeOf,
  guessCategory,
  MAX_UPLOAD_BYTES,
  storeFile,
} from "@/lib/services/document.service";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Upload, store, and extract in one request. The client shows progress while it runs. */
export const POST = withContext(
  async (ctx, req) => {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return jsonError(400, "Send the file as multipart form data");
    }
    const file = form.get("file");
    if (!(file instanceof File)) return jsonError(422, "Choose a file to upload");
    if (file.size === 0) return jsonError(422, "This file is empty");
    if (file.size > MAX_UPLOAD_BYTES) return jsonError(413, "Files must be 10 MB or smaller");
    const type = fileTypeOf(file.name, file.type);
    if (!type) return jsonError(415, "Upload a PDF, Excel (.xlsx, .xls, .csv), JPG or PNG file");
    const buffer = Buffer.from(await file.arrayBuffer());
    if (!contentMatches(buffer, type, file.name)) return jsonError(415, "The file content does not match its type");

    const doc = await ctx.repo.createDocument({
      smeId: ctx.profile.id,
      fileName: file.name.slice(0, 200),
      fileType: type,
      mimeType: file.type,
      size: file.size,
      category: guessCategory(file.name),
      fileUrl: null,
      status: "processing",
      ocrText: null,
      extractedFields: [],
      warnings: [],
      error: null,
      recordId: null,
      uploadedAt: new Date().toISOString(),
    });

    // Demo uploads are processed but never sent to file storage.
    const [fileUrl, processed] = await Promise.all([
      ctx.isDemo ? Promise.resolve(null) : storeFile(buffer, file.name, type),
      extractDocument(buffer, type),
    ]);
    const found = processed.extraction?.fields.filter((f) => f.value !== null).length ?? 0;
    const updated = await ctx.repo.updateDocument(ctx.profile.id, doc.id, {
      fileUrl,
      ocrText: processed.ocrText,
      extractedFields: processed.extraction?.fields ?? [],
      warnings: processed.extraction?.warnings ?? [],
      status: processed.error || found === 0 ? "failed" : "review",
      error: processed.error ?? (found === 0 ? "No financial figures were recognised in this file. Check the labels, or enter the numbers by hand." : null),
    });
    return Response.json({ document: updated }, { status: 201 });
  },
  { needsProfile: true, rateLimitKey: "upload" },
);
