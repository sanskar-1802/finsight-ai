import { env, features } from "@/lib/env";
import type { DocumentRecord } from "@/lib/types";
import {
  detectScale,
  extractFromLabeledValues,
  extractWithLlm,
  labeledValuesFromText,
  type ExtractionResult,
  type LabeledValue,
} from "./extraction.service";

/** Upload validation, storage, Excel parsing and OCR. */

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const TYPES: Record<string, DocumentRecord["fileType"]> = {
  "application/pdf": "pdf",
  "image/jpeg": "image",
  "image/png": "image",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "excel",
  "application/vnd.ms-excel": "excel",
  "text/csv": "excel",
};

const EXTENSIONS: Record<string, DocumentRecord["fileType"]> = {
  pdf: "pdf",
  jpg: "image",
  jpeg: "image",
  png: "image",
  xlsx: "excel",
  xls: "excel",
  csv: "excel",
};

/** File type from MIME type, falling back to the extension. Null when not accepted. */
export function fileTypeOf(name: string, mime: string): DocumentRecord["fileType"] | null {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const byExt = EXTENSIONS[ext] ?? null;
  const byMime = TYPES[mime] ?? null;
  // Both must agree when both are known, so a renamed file is rejected.
  if (byMime && byExt && byMime !== byExt) return null;
  return byExt ?? byMime;
}

/** Check magic bytes so the content matches the claimed type. */
export function contentMatches(buffer: Buffer, type: DocumentRecord["fileType"], name: string): boolean {
  const head = buffer.subarray(0, 8);
  if (type === "pdf") return head.subarray(0, 4).toString("latin1") === "%PDF";
  if (type === "image") {
    const png = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
    const jpg = head[0] === 0xff && head[1] === 0xd8;
    return png || jpg;
  }
  if (name.toLowerCase().endsWith(".csv")) return true;
  const zip = head[0] === 0x50 && head[1] === 0x4b; // xlsx is a zip
  const ole = head[0] === 0xd0 && head[1] === 0xcf; // legacy xls
  return zip || ole;
}

export function guessCategory(name: string): string {
  const n = name.toLowerCase();
  if (/balance|bs\b/.test(n)) return "Balance sheet";
  if (/profit|loss|p&l|pnl|income/.test(n)) return "Income statement";
  if (/bank/.test(n)) return "Bank statement";
  if (/gst/.test(n)) return "GST return";
  return "Financial statement";
}

/** Store the file privately in Cloudinary. Returns null when storage is not configured. */
export async function storeFile(buffer: Buffer, name: string, type: DocumentRecord["fileType"]): Promise<string | null> {
  if (!features.fileStorage) return null;
  try {
    const { v2: cloudinary } = await import("cloudinary");
    cloudinary.config({ secure: true }); // reads CLOUDINARY_URL
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          resource_type: type === "image" ? "image" : "raw",
          type: "authenticated",
          folder: "finsight/documents",
          use_filename: false,
          filename_override: name,
        },
        (error, res) => (error || !res ? reject(error) : resolve(res)),
      );
      stream.end(buffer);
    });
    return result.secure_url;
  } catch (error) {
    console.error("[upload] Cloudinary failed:", (error as Error).message);
    return null;
  }
}

/** Rows of (label, number) from every sheet of a workbook. */
export async function parseSpreadsheet(buffer: Buffer): Promise<{ rows: LabeledValue[]; text: string }> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(buffer, { type: "buffer" });
  const rows: LabeledValue[] = [];
  const lines: string[] = [];
  for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name];
    const data = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, blankrows: false });
    for (const r of data) {
      const cells = r.filter((c) => c !== null && c !== undefined && c !== "");
      lines.push(cells.join("  "));
      const label = cells.find((c) => typeof c === "string" && /[a-z]/i.test(c)) as string | undefined;
      if (!label) continue;
      const after = cells.slice(cells.indexOf(label) + 1);
      const num = after
        .map((c) => (typeof c === "number" ? c : typeof c === "string" ? Number.parseFloat(c.replace(/[,₹\s]/g, "")) : NaN))
        .find((x) => Number.isFinite(x));
      if (num !== undefined) rows.push({ label, value: num });
    }
  }
  return { rows, text: lines.join("\n") };
}

async function visionClient() {
  const { ImageAnnotatorClient } = await import("@google-cloud/vision");
  return env.visionKeyJson
    ? new ImageAnnotatorClient({ credentials: JSON.parse(env.visionKeyJson) })
    : new ImageAnnotatorClient();
}

/** OCR with Google Cloud Vision DOCUMENT_TEXT_DETECTION. PDFs: first 5 pages. */
export async function ocr(buffer: Buffer, type: "pdf" | "image"): Promise<string> {
  const client = await visionClient();
  if (type === "image") {
    const [res] = await client.documentTextDetection({ image: { content: buffer } });
    return res.fullTextAnnotation?.text ?? "";
  }
  const [res] = await client.batchAnnotateFiles({
    requests: [
      {
        inputConfig: { content: buffer, mimeType: "application/pdf" },
        features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
        pages: [1, 2, 3, 4, 5],
      },
    ],
  });
  return (res.responses?.[0]?.responses ?? [])
    .map((p) => p.fullTextAnnotation?.text ?? "")
    .join("\n");
}

export interface ProcessedDocument {
  ocrText: string | null;
  extraction: ExtractionResult | null;
  error: string | null;
}

export async function extractDocument(buffer: Buffer, type: DocumentRecord["fileType"]): Promise<ProcessedDocument> {
  try {
    if (type === "excel") {
      const { rows, text } = await parseSpreadsheet(buffer);
      const extraction = extractFromLabeledValues(rows, detectScale(text));
      return { ocrText: text.slice(0, 50_000), extraction, error: null };
    }
    if (!features.ocr) {
      return {
        ocrText: null,
        extraction: null,
        error:
          "Reading PDFs and images needs Google Cloud Vision, which is not set up on this server. Upload an Excel file, or enter the numbers on the Financial Data page.",
      };
    }
    const text = await ocr(buffer, type);
    if (!text.trim()) {
      return { ocrText: "", extraction: null, error: "No text could be read from this file. Try a clearer scan or an Excel export." };
    }
    const extraction =
      (await extractWithLlm(text)) ?? extractFromLabeledValues(labeledValuesFromText(text), detectScale(text));
    return { ocrText: text.slice(0, 50_000), extraction, error: null };
  } catch (error) {
    console.error("[extract] failed:", (error as Error).message);
    return { ocrText: null, extraction: null, error: "This file could not be read. Check that it is not password protected, or enter the numbers by hand." };
  }
}
