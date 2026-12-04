import type { Metadata } from "next";
import { PageHeader } from "@/components/app-shell/page-header";
import { UploadView } from "@/components/upload-view";
import { requireProfile } from "@/lib/context";
import { features } from "@/lib/env";

export const metadata: Metadata = { title: "Upload Documents | FinSight AI" };

export default async function UploadPage() {
  const ctx = await requireProfile();
  const docs = (await ctx.repo.listDocuments(ctx.profile.id)).map(({ ocrText: _t, ...d }) => d);
  return (
    <>
      <PageHeader
        title="Upload documents"
        subtitle="Upload a statement and we will read the figures for you to check before anything is saved."
        demo={ctx.isDemo}
      />
      <UploadView initialDocs={docs} ocrEnabled={features.ocr} />
    </>
  );
}
