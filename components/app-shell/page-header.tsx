import type { ReactNode } from "react";
import Link from "next/link";
import { BellIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr";
import { Tag } from "@/components/ui/tag";

export interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  /** Show the "Demo data" tag. */
  demo?: boolean;
  /** Extra controls on the right, before search. */
  actions?: ReactNode;
}

/**
 * Top bar: title and subtitle on the left; demo tag, search and notifications
 * on the right. Search is a GET form to the factor search on Risk Explanation.
 */
export function PageHeader({ title, subtitle, demo = false, actions }: PageHeaderProps) {
  return (
    <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold">{title}</h1>
        {subtitle ? <p className="mt-1.5 max-w-[65ch] text-[15px] text-muted-foreground">{subtitle}</p> : null}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {actions}
        {demo ? (
          <Tag tone="brand" className="px-2.5 py-1">
            Demo data
          </Tag>
        ) : null}
        <form action="/risk-explanation" role="search">
          <label className="flex h-11 items-center gap-2 rounded-md border border-border bg-card px-3 text-muted-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
            <MagnifyingGlassIcon size={17} aria-hidden="true" className="shrink-0" />
            <span className="sr-only">Search risk factors</span>
            <input
              type="search"
              name="q"
              placeholder="Search factors"
              className="w-[150px] bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
        </form>
        <Link
          href="/settings?tab=notifications"
          aria-label="Notification settings"
          className="inline-flex size-11 items-center justify-center rounded-md border border-border bg-card text-foreground transition-[transform,background-color,color] duration-200 hover:bg-brand-soft hover:text-brand-ink active:scale-[0.98]"
        >
          <BellIcon size={18} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
