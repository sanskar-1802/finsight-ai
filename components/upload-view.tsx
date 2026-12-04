"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent } from "react";
import {
  CheckCircleIcon,
  CloudArrowUpIcon,
  DownloadSimpleIcon,
  FileIcon,
  FilePdfIcon,
  FileXlsIcon,
  ImageIcon,
  LockKeyIcon,
  SparkleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { ExtractionReview } from "@/components/extraction-review";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import type { DocumentRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

export type ClientDoc = Omit<DocumentRecord, "ocrText">;

interface Pending {
  key: string;
  name: string;
  size: number;
  progress: number;
  phase: "uploading" | "analyzing" | "error";
  error?: string;
}

const ACCEPT = ".pdf,.xlsx,.xls,.csv,.jpg,.jpeg,.png";
const MAX = 10 * 1024 * 1024;

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function TypeIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return <FilePdfIcon size={22} aria-hidden="true" />;
  if (ext === "xlsx" || ext === "xls" || ext === "csv") return <FileXlsIcon size={22} aria-hidden="true" />;
  if (ext === "jpg" || ext === "jpeg" || ext === "png") return <ImageIcon size={22} aria-hidden="true" />;
  return <FileIcon size={22} aria-hidden="true" />;
}

/** Upload with real byte progress (XHR), then wait for the server to extract. */
function send(file: File, onProgress: (p: number) => void, onUploaded: () => void): Promise<ClientDoc> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/documents/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.upload.onload = onUploaded;
    xhr.onload = () => {
      const body = (() => {
        try {
          return JSON.parse(xhr.responseText);
        } catch {
          return {};
        }
      })();
      if (xhr.status >= 200 && xhr.status < 300) resolve(body.document);
      else reject(new Error(body.error ?? "Upload failed"));
    };
    xhr.onerror = () => reject(new Error("Network error. Check your connection and try again."));
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
}

export function UploadView({ initialDocs, ocrEnabled }: { initialDocs: ClientDoc[]; ocrEnabled: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [docs, setDocs] = useState(initialDocs);
  const [pending, setPending] = useState<Pending[]>([]);
  const [dragging, setDragging] = useState(false);
  const [reviewId, setReviewId] = useState<string | null>(initialDocs.find((d) => d.status === "review")?.id ?? null);

  function patch(key: string, p: Partial<Pending>) {
    setPending((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)));
  }

  async function handle(files: FileList | File[]) {
    for (const file of Array.from(files)) {
      const key = `${file.name}-${file.size}-${Date.now()}`;
      if (file.size > MAX) {
        setPending((xs) => [...xs, { key, name: file.name, size: file.size, progress: 0, phase: "error", error: "Files must be 10 MB or smaller" }]);
        continue;
      }
      setPending((xs) => [...xs, { key, name: file.name, size: file.size, progress: 0, phase: "uploading" }]);
      try {
        const doc = await send(
          file,
          (progress) => patch(key, { progress }),
          () => patch(key, { progress: 100, phase: "analyzing" }),
        );
        setPending((xs) => xs.filter((x) => x.key !== key));
        setDocs((ds) => [doc, ...ds]);
        if (doc.status === "review") setReviewId(doc.id);
      } catch (e) {
        patch(key, { phase: "error", error: (e as Error).message });
      }
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) void handle(e.dataTransfer.files);
  }

  const review = docs.find((d) => d.id === reviewId && d.status === "review") ?? null;

  return (
    <div className="flex flex-col gap-4.5">
      <div className="grid grid-cols-1 gap-4.5 lg:grid-cols-[1fr_320px]">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-card px-6 py-12 text-center transition-colors",
            dragging ? "border-brand bg-brand-soft" : "border-brand-line",
          )}
        >
          <span className="inline-flex size-14 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
            <CloudArrowUpIcon size={28} aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-semibold">Drag and drop your statements here</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {ocrEnabled ? "PDF, Excel, JPG or PNG, up to 10 MB each" : "Excel or CSV, up to 10 MB each. PDF and image reading is not set up on this server."}
            </p>
          </div>
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            id="file-input"
            onChange={(e) => {
              if (e.target.files?.length) void handle(e.target.files);
              e.target.value = "";
            }}
          />
          <div className="flex flex-wrap justify-center gap-2.5">
            <Button onClick={() => input.current?.click()}>Choose files</Button>
            <Button asChild variant="secondary">
              <a href="/samples/abc-enterprises-statement.xlsx" download>
                <DownloadSimpleIcon size={16} aria-hidden="true" />
                Sample statement
              </a>
            </Button>
          </div>
        </div>

        <Card>
          <CardTitle className="mb-3">What you can upload</CardTitle>
          <ul className="flex flex-col gap-2 text-sm">
            {["Balance sheet", "Profit and loss statement", "Bank statement summary", "Excel export from Tally or Zoho"].map((x) => (
              <li key={x} className="flex items-center gap-2">
                <CheckCircleIcon size={16} aria-hidden="true" className="shrink-0 text-success" />
                {x}
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-start gap-2 rounded-lg bg-secondary/70 p-3 text-[13px] text-muted-foreground">
            <LockKeyIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            Files travel over HTTPS and are stored privately. Nothing is saved to your record until you confirm the values.
          </p>
        </Card>
      </div>

      {pending.length + docs.length > 0 ? (
        <section aria-label="Your documents">
          <h2 className="mb-3 text-xl font-bold">Documents</h2>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3" aria-live="polite">
            {pending.map((p) => (
              <li key={p.key}>
                <Card className="flex items-start gap-3 p-4">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink"><TypeIcon name={p.name} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{p.name}</p>
                    <p className="text-[13px] text-muted-foreground">{kb(p.size)}</p>
                    {p.phase === "error" ? (
                      <p role="alert" className="mt-2 text-[13px] font-medium text-destructive">{p.error}</p>
                    ) : (
                      <>
                        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.progress} aria-label={`Uploading ${p.name}`} className="mt-2 h-1.5 overflow-hidden rounded-sm bg-muted">
                          <div className="h-full rounded-sm bg-brand transition-[width] duration-200" style={{ width: `${p.progress}%` }} />
                        </div>
                        <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-brand-ink">
                          {p.phase === "analyzing" ? <><SparkleIcon size={14} aria-hidden="true" className="animate-pulse" />AI is analyzing...</> : `Uploading ${p.progress}%`}
                        </p>
                      </>
                    )}
                  </div>
                </Card>
              </li>
            ))}
            {docs.map((d) => (
              <li key={d.id}>
                <Card className={cn("flex items-start gap-3 p-4", d.id === reviewId && "outline-2 outline-brand-line")}>
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-ink"><TypeIcon name={d.fileName} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{d.fileName}</p>
                    <p className="text-[13px] text-muted-foreground">{d.category}, {kb(d.size)}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {d.status === "review" ? <Tag tone="warning">Needs review</Tag> : null}
                      {d.status === "confirmed" ? <Tag tone="success">Complete</Tag> : null}
                      {d.status === "failed" ? <Tag tone="danger">Could not read</Tag> : null}
                      {d.status === "review" && d.id !== reviewId ? (
                        <button type="button" className="rounded-sm text-[13px] font-semibold text-brand-ink hover:text-brand" onClick={() => setReviewId(d.id)}>
                          Review values
                        </button>
                      ) : null}
                    </div>
                    {d.error ? (
                      <p className="mt-2 flex items-start gap-1.5 text-[13px] text-muted-foreground">
                        <WarningIcon size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-destructive" />
                        {d.error}
                      </p>
                    ) : null}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {review ? (
        <ExtractionReview
          key={review.id}
          doc={review}
          onConfirmed={() => {
            router.push("/risk-assessment");
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}
