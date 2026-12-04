import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  ChartLineUpIcon,
  CloudArrowUpIcon,
  EyeSlashIcon,
  FileTextIcon,
  GaugeIcon,
  ListChecksIcon,
  LockKeyIcon,
  ShieldCheckIcon,
  SparkleIcon,
  StorefrontIcon,
  TableIcon,
  TrashIcon,
} from "@phosphor-icons/react/dist/ssr";
import { demoAction } from "@/app/actions/auth";
import { Logo } from "@/components/logo";
import { RiskGauge } from "@/components/risk-gauge";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import { ABC_ENTERPRISES } from "@/lib/data/sampleCompany";
import { formatFactorValue } from "@/lib/factorDisplay";
import { formatPoints } from "@/lib/format";
import { draftRecommendations } from "@/lib/services/recommend.service";
import { assessRisk } from "@/lib/services/riskEngine";

export const metadata: Metadata = {
  title: "FinSight AI | Know your financial risk, and exactly why",
  description: "FinSight AI turns your statements into a clear risk score, explains every point, and shows what to fix first.",
};

// Everything numeric on this page comes from the real engine run on the demo company.
const result = assessRisk(ABC_ENTERPRISES);
const actions = draftRecommendations(ABC_ENTERPRISES, result);
const byImpact = [...result.factors].sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
const REVENUE = [3.4, 3.6, 3.5, 3.8, 3.9, 4.0, 4.1, 4.0, 4.3, 4.4, 4.6, 4.9];

function Sparkline() {
  const w = 300;
  const h = 72;
  const min = 3.2;
  const max = 5.0;
  const pts = REVENUE.map((v, i) => `${((i / (REVENUE.length - 1)) * w).toFixed(1)},${(h - ((v - min) / (max - min)) * h).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h + 4}`} className="h-20 w-full" role="img" aria-label="Monthly revenue rising from 3.4 lakh to 4.9 lakh over 12 months">
      <polygon points={`0,${h + 4} ${pts} ${w},${h + 4}`} style={{ fill: "var(--brand)", opacity: 0.1 }} />
      <polyline points={pts} fill="none" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" style={{ stroke: "var(--brand)" }} />
    </svg>
  );
}

function SampleLink({ className }: { className?: string }) {
  return (
    <form action={demoAction} className={className}>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-sm px-1 text-[15px] font-semibold text-brand-ink underline-offset-4 transition-colors hover:text-brand hover:underline"
      >
        See sample dashboard
        <ArrowRightIcon size={16} aria-hidden="true" />
      </button>
    </form>
  );
}

export default function LandingPage() {
  const maxPts = Math.max(...result.factors.map((f) => Math.abs(f.points)));
  return (
    <div className="min-h-dvh bg-background">
      <a href="#main" className="absolute top-3 -left-[9999px] z-20 rounded-md bg-brand px-3.5 py-2.5 font-semibold text-brand-foreground focus:left-3">
        Skip to content
      </a>
      <header className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="flex items-center gap-1 text-[15px] font-medium">
          <a href="#features" className="hidden rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground md:inline-block">Features</a>
          <a href="#how" className="hidden rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground md:inline-block">How it works</a>
          <a href="#security" className="hidden rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground md:inline-block">Security</a>
          <Link href="/login" className="rounded-md px-3 py-2 font-semibold text-foreground transition-colors hover:text-brand-ink">Sign in</Link>
        </nav>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 [background:radial-gradient(600px_380px_at_78%_30%,color-mix(in_oklch,var(--brand)_14%,transparent),transparent_70%),radial-gradient(420px_300px_at_92%_80%,color-mix(in_oklch,var(--chart-2)_14%,transparent),transparent_70%)]" />
          <div className="relative mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
            <div className="fs-reveal">
              <h1 className="text-[clamp(40px,5.2vw,60px)] leading-[1.05] font-bold tracking-[-0.045em]">
                Know your financial risk, and <span className="text-brand-ink">exactly why.</span>
              </h1>
              <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-muted-foreground">
                FinSight AI turns your statements into a clear risk score, explains every point, and shows what to fix first.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button asChild className="min-h-12 px-6 text-[15px]">
                  <Link href="/signup">Check my risk</Link>
                </Button>
                <SampleLink />
              </div>
            </div>

            <div className="fs-reveal relative mx-auto w-full max-w-[440px] [animation-delay:120ms]">
              {/* Extra bottom padding leaves room for the overlapping "Do this first" card. */}
              <div className="rounded-xl bg-card p-6 shadow-card sm:pb-14">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-muted-foreground">ABC Enterprises</p>
                  <Tag tone="warning">{result.band} risk</Tag>
                </div>
                <RiskGauge score={result.score} band={result.band} className="mx-auto mt-2 w-64" />
                <ul className="mt-3 flex flex-col gap-2">
                  {byImpact.slice(0, 3).map((f) => (
                    <li key={f.key} className="flex items-center justify-between gap-3 rounded-lg bg-secondary/70 px-3 py-2.5 text-sm">
                      <span className="min-w-0">
                        <span className="block font-semibold">{f.name}</span>
                        <span className="block text-[13px] text-muted-foreground">{formatFactorValue(f)}</span>
                      </span>
                      <span className={f.points > 0 ? "font-bold text-risk-up" : "font-bold text-success"}>{formatPoints(f.points)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative -mt-6 ml-auto w-[78%] rounded-xl bg-brand p-4 text-brand-foreground shadow-xl sm:absolute sm:-right-6 sm:-bottom-12 sm:mt-0 sm:w-64">
                <p className="flex items-center gap-1.5 text-[13px] font-semibold opacity-90">
                  <SparkleIcon size={15} aria-hidden="true" />
                  Do this first
                </p>
                <p className="mt-1 font-semibold">{actions[0].title}</p>
                <p className="mt-0.5 text-[13px] opacity-90">{actions[0].expectedPoints} points on your score</p>
              </div>
            </div>
          </div>
        </section>

        {/* Bento */}
        <section id="features" className="mx-auto max-w-[1200px] scroll-mt-6 px-4 py-20 sm:px-6">
          <h2 className="max-w-[20ch] text-4xl font-bold tracking-[-0.04em]">A score you can read, and a plan you can act on.</h2>
          <div className="mt-10 grid grid-cols-1 gap-4.5 md:grid-cols-6">
            <article className="flex flex-col justify-between rounded-xl bg-brand p-7 text-brand-foreground md:col-span-4 md:row-span-2">
              <div>
                <h3 className="text-2xl font-bold tracking-[-0.03em]">Every point of your score, explained</h3>
                <p className="mt-2 max-w-[48ch] text-[15px] leading-relaxed opacity-90">
                  See which numbers pushed your risk up and which pulled it down, in plain language.
                </p>
              </div>
              <ul className="mt-8 flex flex-col gap-2.5" aria-label="Score contributions for the sample company">
                {byImpact.map((f) => (
                  <li key={f.key} className="grid grid-cols-[minmax(110px,150px)_1fr_40px] items-center gap-3 text-sm">
                    <span className="truncate opacity-90">{f.name}</span>
                    <span className="h-2.5 overflow-hidden rounded-sm bg-brand-foreground/15">
                      <span className="block h-full rounded-sm bg-brand-foreground" style={{ width: `${(Math.abs(f.points) / maxPts) * 100}%`, opacity: f.points > 0 ? 1 : 0.55 }} />
                    </span>
                    <span className="text-right font-bold tabular-nums">{formatPoints(f.points)}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="rounded-xl bg-success-bg p-6 md:col-span-2">
              <CloudArrowUpIcon size={26} aria-hidden="true" className="text-success" />
              <h3 className="mt-3 text-lg font-bold">Upload, don&apos;t type</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Drop in a balance sheet or P&amp;L. We read the figures and you check them before anything is saved.</p>
            </article>
            <article className="rounded-xl bg-card p-6 shadow-card md:col-span-2">
              <ListChecksIcon size={26} aria-hidden="true" className="text-brand-ink" />
              <h3 className="mt-3 text-lg font-bold">Actions ranked by impact</h3>
              <ol className="mt-3 flex flex-col gap-2 text-sm">
                {actions.slice(0, 3).map((a) => (
                  <li key={a.factor} className="flex items-center gap-2.5">
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm bg-brand-soft text-xs font-bold text-brand-ink">{a.priority}</span>
                    <span className="min-w-0 flex-1 truncate">{a.title}</span>
                    <span className="font-semibold text-success">{a.expectedPoints}</span>
                  </li>
                ))}
              </ol>
            </article>
            <article className="rounded-xl bg-card p-6 shadow-card md:col-span-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <ChartLineUpIcon size={26} aria-hidden="true" className="text-brand-ink" />
                  <h3 className="mt-3 text-lg font-bold">Trends you can read at a glance</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Revenue, profit, cash and debt over 3 months to 3 years.</p>
                </div>
                <span className="text-right text-sm text-muted-foreground"><span className="block text-2xl font-bold text-foreground">₹4.9 L</span>Nov revenue</span>
              </div>
              <Sparkline />
            </article>
            <article className="rounded-xl bg-warning-bg p-6 md:col-span-2">
              <FileTextIcon size={26} aria-hidden="true" className="text-warning" />
              <h3 className="mt-3 text-lg font-bold">Reports to share</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">A PDF or Excel report for your bank, investor or accountant, in one click.</p>
            </article>
          </div>
        </section>

        {/* Four moves */}
        <section id="how" className="scroll-mt-6 bg-brand-soft">
          <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6">
            <h2 className="text-4xl font-bold tracking-[-0.04em]">From statements to a plan in four moves</h2>
            <ol className="relative mt-12 grid grid-cols-1 gap-8 md:grid-cols-4">
              <span aria-hidden="true" className="absolute top-6 right-[12%] left-[12%] hidden h-0.5 bg-brand-line md:block" />
              {[
                { icon: StorefrontIcon, title: "Set up your profile", text: "Your industry, size and how long you have been trading." },
                { icon: TableIcon, title: "Add your numbers", text: "Type them in or upload last year's statements." },
                { icon: GaugeIcon, title: "Get your score", text: "A 0 to 100 risk score with every point accounted for." },
                { icon: ListChecksIcon, title: "Act on it", text: "Work through actions ranked by how much they help." },
              ].map((s) => (
                <li key={s.title} className="relative">
                  <span className="relative inline-flex size-12 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-card">
                    <s.icon size={24} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
                  <p className="mt-1 max-w-[30ch] text-[15px] text-muted-foreground">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Formula */}
        <section className="mx-auto max-w-[1200px] px-4 py-24 text-center sm:px-6">
          <p className="text-[clamp(44px,8vw,104px)] leading-none font-bold tracking-[-0.05em]" aria-label={`50 plus ${result.raisesTotal} minus ${Math.abs(result.lowersTotal)} equals ${result.score}`}>
            50 <span className="text-muted-foreground">+</span> <span className="text-risk-up">{result.raisesTotal}</span>{" "}
            <span className="text-muted-foreground">-</span> <span className="text-success">{Math.abs(result.lowersTotal)}</span>{" "}
            <span className="text-muted-foreground">=</span> <span className="text-brand-ink">{result.score}</span>
          </p>
          <p className="mx-auto mt-6 max-w-[52ch] text-lg text-muted-foreground">
            AI writes the explanations in plain language, but it never sets the score.
          </p>
        </section>

        {/* Security */}
        <section id="security" className="mx-auto grid max-w-[1200px] scroll-mt-6 grid-cols-1 gap-10 px-4 pb-24 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl font-bold tracking-[-0.04em]">Your numbers stay yours.</h2>
            <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-muted-foreground">
              Financial statements are sensitive. FinSight AI is built so only you can see yours.
            </p>
          </div>
          <ul className="flex flex-col gap-6">
            {[
              { icon: LockKeyIcon, title: "Encrypted in transit", text: "Every request uses HTTPS. Sessions live in a secure, HTTP-only cookie." },
              { icon: EyeSlashIcon, title: "Private by default", text: "Every query is scoped to your business. Uploaded files are stored privately." },
              { icon: ShieldCheckIcon, title: "You confirm every value", text: "Figures read from documents are never saved until you have checked them." },
              { icon: TrashIcon, title: "Export or delete any time", text: "Download everything we hold, or delete your account and all its data." },
            ].map((x) => (
              <li key={x.title} className="flex gap-4">
                <x.icon size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-brand-ink" />
                <span>
                  <span className="block text-[17px] font-semibold">{x.title}</span>
                  <span className="mt-0.5 block text-[15px] text-muted-foreground">{x.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-[1200px] px-4 pb-20 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-brand-soft p-8 md:flex-row md:items-center md:p-12">
            <div>
              <h2 className="text-3xl font-bold tracking-[-0.04em]">See where your business stands.</h2>
              <p className="mt-2 text-[17px] text-muted-foreground">Free, about five minutes, with last year&apos;s statements at hand.</p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Button asChild className="min-h-12 px-6 text-[15px]">
                <Link href="/signup">Check my risk</Link>
              </Button>
              <SampleLink />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-[60ch]">
            <Logo className="px-0" />
            <p className="mt-3">
              A research project at Chitkara University by Sanskar Mishra and Priyanka, guided by Dr. Rajat Takkar.
            </p>
            <p className="mt-2">FinSight AI provides decision support, not financial advice. Check important decisions with a qualified advisor.</p>
          </div>
          <nav aria-label="Footer" className="flex gap-4">
            <Link href="/privacy" className="rounded-sm font-medium hover:text-foreground">Privacy</Link>
            <Link href="/login" className="rounded-sm font-medium hover:text-foreground">Sign in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
