import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Privacy | FinSight AI" };

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex h-[68px] max-w-[760px] items-center px-4 sm:px-6">
        <Logo />
      </header>
      <main className="mx-auto max-w-[760px] px-4 pt-6 pb-20 sm:px-6">
        <h1 className="text-4xl font-bold tracking-[-0.04em]">Privacy</h1>
        <div className="mt-6 flex max-w-[65ch] flex-col gap-4 text-[16px] leading-relaxed">
          <p>FinSight AI is a university research prototype. This page explains what it stores and why.</p>
          <h2 className="mt-4 text-xl font-bold">What we store</h2>
          <p>Your name and email, your business profile, the financial figures you enter or confirm, the assessments and recommendations made from them, and your settings. Passwords are stored only as a bcrypt hash.</p>
          <h2 className="mt-4 text-xl font-bold">Uploaded documents</h2>
          <p>Files are stored privately when file storage is set up, and read with Google Cloud Vision when OCR is set up. Extracted values are never saved to your record until you confirm them.</p>
          <h2 className="mt-4 text-xl font-bold">AI services</h2>
          <p>To write explanations, the app may send the computed ratios, thresholds and points (not your raw statements) to the configured language model provider. The provider never sees your name or email. The risk score itself is calculated without AI.</p>
          <h2 className="mt-4 text-xl font-bold">Your choices</h2>
          <p>You can export everything stored for your account or delete it at any time from Settings, Data and privacy.</p>
          <p className="mt-4">
            <Link href="/" className="font-semibold text-brand-ink hover:text-brand">Back to home</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
