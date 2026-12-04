"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileTextIcon,
  GaugeIcon,
  GearIcon,
  LightbulbIcon,
  SignOutIcon,
  SparkleIcon,
  SquaresFourIcon,
  StorefrontIcon,
  TableIcon,
  TrendUpIcon,
  UploadSimpleIcon,
  type Icon,
} from "@phosphor-icons/react";
import { signOutAction } from "@/app/actions/auth";
import { Logo } from "@/components/logo";
import { NAV_ITEMS, type NavSlug } from "@/lib/nav";
import { cn } from "@/lib/utils";

const ICONS: Record<NavSlug, Icon> = {
  dashboard: SquaresFourIcon,
  profile: StorefrontIcon,
  "financial-data": TableIcon,
  upload: UploadSimpleIcon,
  "risk-assessment": GaugeIcon,
  "risk-explanation": LightbulbIcon,
  recommendations: SparkleIcon,
  trends: TrendUpIcon,
  reports: FileTextIcon,
  settings: GearIcon,
};

export interface SidebarProps {
  companyName: string;
  companyDetail: string;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase() || "FS";
}

export function Sidebar({ companyName, companyDetail }: SidebarProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main navigation"
      className="flex flex-col gap-4 border-b border-sidebar-border bg-sidebar px-3.5 py-4 text-sidebar-foreground md:sticky md:top-0 md:h-dvh md:w-[236px] md:shrink-0 md:gap-7 md:overflow-y-auto md:border-r md:border-b-0 md:py-6"
    >
      <div className="flex items-center justify-between gap-2">
        <Logo href="/dashboard" />
        <form action={signOutAction} className="md:hidden">
          <button
            type="submit"
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-brand-soft hover:text-brand-ink active:scale-[0.98]"
            aria-label="Sign out"
          >
            <SignOutIcon size={18} aria-hidden="true" />
          </button>
        </form>
      </div>

      {/* Below md the items sit in one row that scrolls sideways. */}
      <ul className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {NAV_ITEMS.map(({ slug, label }) => {
          const href = `/${slug}`;
          const active = pathname === href || pathname.startsWith(`${href}/`);
          const NavIcon = ICONS[slug];
          return (
            <li key={slug} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm whitespace-nowrap transition-colors duration-200 active:scale-[0.98]",
                  active
                    ? "bg-brand-soft font-semibold text-brand-ink"
                    : "font-medium text-muted-foreground hover:bg-brand-soft hover:text-brand-ink",
                )}
              >
                <NavIcon size={18} aria-hidden="true" className="shrink-0" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto hidden items-center gap-2.5 rounded-lg bg-sidebar-accent p-3 md:flex">
        <span
          aria-hidden="true"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand text-[13px] font-bold text-brand-foreground"
        >
          {initials(companyName)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">{companyName}</span>
          <span className="truncate text-xs text-muted-foreground">{companyDetail}</span>
        </span>
        <form action={signOutAction}>
          <button
            type="submit"
            className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-brand-soft hover:text-brand-ink active:scale-[0.98]"
            aria-label="Sign out"
            title="Sign out"
          >
            <SignOutIcon size={17} aria-hidden="true" />
          </button>
        </form>
      </div>
    </nav>
  );
}
