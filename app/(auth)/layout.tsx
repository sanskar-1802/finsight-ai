import { LockKeyIcon } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/logo";
import { RiskGauge } from "@/components/risk-gauge";

/** Split layout: cobalt brand panel on the left, form on the right. Stacks below lg. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background lg:grid-cols-[minmax(420px,5fr)_7fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand p-10 text-brand-foreground lg:flex">
        <Logo inverse />
        <div className="max-w-md">
          <h2 className="text-4xl leading-[1.1] font-bold tracking-tight">Smarter financial insights. Stronger SMEs.</h2>
          <p className="mt-4 text-[17px] leading-relaxed opacity-90">
            A clear risk score from your own numbers, every point explained, and a short list of what to fix first.
          </p>
          <div className="mt-8 w-72 rounded-xl bg-card p-5 text-card-foreground shadow-xl" aria-hidden="true">
            <p className="text-sm font-semibold text-muted-foreground">Financial risk score</p>
            <RiskGauge score={42} band="Moderate" className="mx-auto mt-2 w-56" />
            <p className="mt-2 text-center text-[13px] text-muted-foreground">Base 50, +13 raises, -21 lowers</p>
          </div>
        </div>
        <p className="flex items-center gap-2 text-sm opacity-90">
          <LockKeyIcon size={16} aria-hidden="true" />
          Encrypted in transit. Your numbers are visible only to you.
        </p>
      </aside>
      <main className="flex flex-col px-4 py-8 sm:px-8">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="m-auto w-full max-w-[420px] py-8">{children}</div>
      </main>
    </div>
  );
}
