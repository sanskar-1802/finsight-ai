import type { Metadata } from "next";
import { PageHeader } from "@/components/app-shell/page-header";
import { SettingsView } from "@/components/settings-view";
import { requireContext } from "@/lib/context";
import { features } from "@/lib/env";

export const metadata: Metadata = { title: "Settings | FinSight AI" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const ctx = await requireContext();
  const { tab } = await searchParams;
  return (
    <>
      <PageHeader title="Settings" subtitle="Your account, notifications, AI preferences and data." demo={ctx.isDemo} />
      <SettingsView
        initialTab={tab}
        name={ctx.user.name}
        email={ctx.user.email}
        provider={ctx.user.provider}
        preferences={ctx.user.preferences}
        isDemo={ctx.isDemo}
        services={{ database: features.database, llm: features.llm, ocr: features.ocr, storage: features.fileStorage }}
      />
    </>
  );
}
