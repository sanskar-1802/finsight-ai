import type { Metadata } from "next";
import { PageHeader } from "@/components/app-shell/page-header";
import { ProfileForm } from "@/components/profile-form";
import { requireContext } from "@/lib/context";

export const metadata: Metadata = { title: "Business Profile | FinSight AI" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const ctx = await requireContext();
  const { welcome } = await searchParams;
  const first = !ctx.profile;
  return (
    <>
      <PageHeader
        title={first ? "Set up your business profile" : "Business profile"}
        subtitle={
          first || welcome
            ? "Tell us about your business first. Age and industry give your score context."
            : "Keep these details current. Years in operation is part of your score."
        }
        demo={ctx.isDemo}
      />
      <ProfileForm profile={ctx.profile} onboarding={first || welcome === "1"} />
    </>
  );
}
