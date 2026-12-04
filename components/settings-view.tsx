"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Tabs } from "radix-ui";
import { DownloadSimpleIcon, SignOutIcon, TrashIcon } from "@phosphor-icons/react";
import { signOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label, Select, Switch } from "@/components/ui/form";
import { Tag } from "@/components/ui/tag";
import type { Preferences } from "@/lib/types";
import { cn } from "@/lib/utils";

const TABS = [
  { value: "account", label: "Account" },
  { value: "security", label: "Security" },
  { value: "notifications", label: "Notifications" },
  { value: "ai", label: "AI preferences" },
  { value: "data", label: "Data and privacy" },
];

async function patchSettings(body: object) {
  const res = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.details?.[0]?.message ?? data.error ?? "Could not save");
  return data;
}

function Row({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border py-4 first:border-t-0 first:pt-0">
      <div className="min-w-0 max-w-[52ch]">
        <p className="text-[15px] font-semibold">{title}</p>
        {hint ? <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

export function SettingsView({
  initialTab,
  name,
  email,
  provider,
  preferences,
  isDemo,
  services,
}: {
  initialTab?: string;
  name: string;
  email: string;
  provider: string;
  preferences: Preferences;
  isDemo: boolean;
  services: { database: boolean; llm: boolean; ocr: boolean; storage: boolean };
}) {
  const router = useRouter();
  const [tab, setTab] = useState(TABS.some((t) => t.value === initialTab) ? initialTab! : "account");
  const [prefs, setPrefs] = useState(preferences);
  const [displayName, setDisplayName] = useState(name);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function savePref<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    const prev = prefs;
    setPrefs({ ...prefs, [key]: value });
    try {
      await patchSettings({ preferences: { [key]: value } });
      setStatus({ kind: "ok", text: "Saved." });
    } catch (e) {
      setPrefs(prev);
      setStatus({ kind: "error", text: (e as Error).message });
    }
  }

  async function saveName() {
    setNameError(null);
    if (displayName.trim().length < 2) return setNameError("Enter your name");
    try {
      await patchSettings({ account: { name: displayName.trim() } });
      setStatus({ kind: "ok", text: "Name updated." });
      router.refresh();
    } catch (e) {
      setNameError((e as Error).message);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    const res = await fetch("/api/account", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: confirmText }) });
    if (!res.ok) {
      setStatus({ kind: "error", text: (await res.json().catch(() => ({}))).error ?? "Could not delete the account" });
      setDeleting(false);
      return;
    }
    await signOutAction();
  }

  return (
    <Tabs.Root value={tab} onValueChange={setTab} className="flex flex-col gap-4.5">
      <Tabs.List aria-label="Settings sections" className="flex gap-1 overflow-x-auto rounded-md bg-secondary p-1">
        {TABS.map((t) => (
          <Tabs.Trigger
            key={t.value}
            value={t.value}
            className={cn(
              "min-h-10 shrink-0 rounded-sm px-3.5 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground active:scale-[0.98]",
              "data-[state=active]:bg-card data-[state=active]:text-brand-ink data-[state=active]:shadow-card",
            )}
          >
            {t.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>

      {status ? (
        <p role="status" className={cn("text-sm font-medium", status.kind === "ok" ? "text-success" : "text-destructive")}>
          {status.text}
        </p>
      ) : null}

      <Tabs.Content value="account">
        <Card>
          <CardTitle className="mb-4">Account</CardTitle>
          <div className="grid max-w-xl grid-cols-1 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Your name</Label>
              <div className="flex flex-wrap gap-2.5">
                <Input id="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} disabled={isDemo} className="max-w-sm" aria-invalid={nameError ? true : undefined} />
                <Button variant="secondary" onClick={saveName} disabled={isDemo || displayName.trim() === name}>Save</Button>
              </div>
              <FieldError>{nameError}</FieldError>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={isDemo ? "Demo account" : email} disabled className="max-w-sm" />
              <p className="text-[13px] text-muted-foreground">
                {provider === "google" ? "Signed in with Google." : provider === "demo" ? "This is the shared demo account." : "Signed in with email and password."}
              </p>
            </div>
            <form action={signOutAction}>
              <Button type="submit" variant="outline">
                <SignOutIcon size={17} aria-hidden="true" />
                Sign out
              </Button>
            </form>
          </div>
        </Card>
      </Tabs.Content>

      <Tabs.Content value="security">
        <Card>
          <CardTitle className="mb-4">Security</CardTitle>
          <Row title="Two-factor authentication" hint="A code from an authenticator app at each sign-in.">
            <Tag tone="neutral">Coming soon</Tag>
          </Row>
          <Row title="Sign-in alerts" hint="Email me when my account is used from a new device. Saved now, sent once email delivery is set up.">
            <Switch label="Sign-in alerts" checked={prefs.signInAlerts} onCheckedChange={(v) => savePref("signInAlerts", v)} />
          </Row>
          <Row title="Session" hint="Sessions last 14 days and are stored in a secure, HTTP-only cookie.">
            <form action={signOutAction}>
              <Button type="submit" variant="secondary" size="sm">Sign out now</Button>
            </form>
          </Row>
        </Card>
      </Tabs.Content>

      <Tabs.Content value="notifications">
        <Card>
          <CardTitle className="mb-1">Notifications</CardTitle>
          <p className="mb-4 text-sm text-muted-foreground">Your choices are saved. Emails start once email delivery is set up for this app.</p>
          <Row title="Assessment ready" hint="When a new score has been calculated.">
            <Switch label="Assessment ready emails" checked={prefs.emailAssessmentReady} onCheckedChange={(v) => savePref("emailAssessmentReady", v)} />
          </Row>
          <Row title="Monthly summary" hint="A short recap of your score and trends each month.">
            <Switch label="Monthly summary emails" checked={prefs.emailMonthlySummary} onCheckedChange={(v) => savePref("emailMonthlySummary", v)} />
          </Row>
          <Row title="Risk band changes" hint="When your score moves into a different band.">
            <Switch label="Risk band change emails" checked={prefs.emailRiskChange} onCheckedChange={(v) => savePref("emailRiskChange", v)} />
          </Row>
        </Card>
      </Tabs.Content>

      <Tabs.Content value="ai">
        <Card>
          <CardTitle className="mb-1">AI preferences</CardTitle>
          <p className="mb-4 text-sm text-muted-foreground">
            These change how explanations are written, never the score. They apply from your next assessment.
          </p>
          <Row title="Explanation language" hint={services.llm ? undefined : "AI text is not set up on this server, so explanations use English templates."}>
            <Select aria-label="Explanation language" value={prefs.language} onChange={(e) => savePref("language", e.target.value as Preferences["language"])} className="w-48">
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
            </Select>
          </Row>
          <Row title="Detail level" hint="Detailed adds the weight of each factor and a practical tip.">
            <Select aria-label="Detail level" value={prefs.detail} onChange={(e) => savePref("detail", e.target.value as Preferences["detail"])} className="w-48">
              <option value="simple">Simple</option>
              <option value="detailed">Detailed</option>
            </Select>
          </Row>
        </Card>
      </Tabs.Content>

      <Tabs.Content value="data" className="flex flex-col gap-4.5">
        <Card>
          <CardTitle className="mb-4">Your data</CardTitle>
          <Row title="Export everything" hint="Your profile, figures, assessments, recommendations and report history as a JSON file.">
            <Button asChild variant="secondary">
              <a href="/api/account" download>
                <DownloadSimpleIcon size={17} aria-hidden="true" />
                Export data
              </a>
            </Button>
          </Row>
          <Row title="Where it is stored" hint="Status of the services this server uses.">
            <div className="flex flex-wrap gap-2">
              <Tag tone={services.database ? "success" : "warning"}>{services.database ? "Database connected" : "In-memory store"}</Tag>
              <Tag tone={services.storage ? "success" : "neutral"}>{services.storage ? "Private file storage" : "Files not kept"}</Tag>
              <Tag tone={services.ocr ? "success" : "neutral"}>{services.ocr ? "OCR on" : "OCR off"}</Tag>
              <Tag tone={services.llm ? "success" : "neutral"}>{services.llm ? "AI text on" : "Template text"}</Tag>
            </div>
          </Row>
        </Card>
        <section className="rounded-xl border border-destructive/40 bg-danger-bg p-5.5" aria-labelledby="danger-title">
          <h2 id="danger-title" className="text-[17px] font-bold text-destructive">Delete account</h2>
          <p className="mt-1 max-w-[65ch] text-sm">
            Permanently deletes your account, business profile, figures, assessments, documents and reports. This cannot be undone.
          </p>
          {isDemo ? (
            <p className="mt-3 text-sm text-muted-foreground">This is your own copy of the demo company. It is removed automatically after 24 hours.</p>
          ) : null}
          {(
            <div className="mt-4 flex flex-wrap items-end gap-2.5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="confirm-delete">Type DELETE to confirm</Label>
                <Input id="confirm-delete" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} className="w-48" autoComplete="off" />
              </div>
              <Button variant="destructive" disabled={confirmText !== "DELETE" || deleting} onClick={deleteAccount}>
                <TrashIcon size={17} aria-hidden="true" />
                {deleting ? "Deleting..." : "Delete account"}
              </Button>
            </div>
          )}
        </section>
      </Tabs.Content>
    </Tabs.Root>
  );
}
