"use client";

import { Building2, CarFront, ExternalLink, History, LayoutDashboard, ListChecks, LogOut, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useEffect } from "react";
import { logout } from "@/app/admin/actions";
import { Logo, Switches } from "./header";
import { usePageTitle, usePreferences } from "./preferences";

const SECTIONS = [
  { key: "dashboard", href: "/admin", icon: LayoutDashboard },
  { key: "cars", href: "/admin/cars", icon: CarFront },
  { key: "listings", href: "/admin/listings", icon: ListChecks },
  { key: "branches", href: "/admin/branches", icon: Building2 },
  { key: "history", href: "/admin/history", icon: History },
  { key: "users", href: "/admin/users", icon: Users },
] as const;

export function AdminShell({ badges, children }: { badges: Record<string, number>; children: React.ReactNode }) {
  const { t } = usePreferences();
  const current = useSelectedLayoutSegment() ?? "dashboard";
  usePageTitle("admin");
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="border-b border-line bg-card lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-2 px-4 pt-3 lg:block lg:px-6 lg:pt-6">
          <Logo />
          <p className="hidden text-sm text-muted lg:mt-2 lg:block">{t.admin.title}</p>
          <Switches className="-mr-2 flex lg:hidden" />
        </div>
        <nav aria-label={t.admin.title} className="flex gap-1 overflow-x-auto p-3 lg:mt-4 lg:flex-col lg:px-4">
          {SECTIONS.map(({ key, href, icon: Icon }) => (
            <Link
              key={key}
              href={href}
              prefetch={false}
              aria-current={current === key ? "page" : undefined}
              className="flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3.5 font-medium whitespace-nowrap text-muted transition-colors hover:bg-raised hover:text-fg aria-[current=page]:bg-primary aria-[current=page]:text-on-primary"
            >
              <Icon size={19} className="shrink-0" aria-hidden />
              {t.admin.nav[key]}
              {badges[key] > 0 && (
                <span className="ml-auto rounded-full bg-fg px-2 py-0.5 text-xs font-bold text-bg tabular-nums">{badges[key]}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 px-4 pb-3 lg:mt-auto lg:flex-col lg:items-stretch lg:pb-6">
          <Switches className="hidden lg:flex" />
          <Link href="/" prefetch={false} className="btn btn-ghost min-h-11! flex-1 py-2! text-sm lg:flex-none">
            <ExternalLink size={17} aria-hidden />
            {t.admin.toSite}
          </Link>
          <form action={logout} className="flex flex-1 lg:flex-none">
            <button type="submit" className="btn btn-ghost min-h-11! flex-1 py-2! text-sm">
              <LogOut size={17} aria-hidden />
              {t.admin.logout}
            </button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </div>
    </div>
  );
}

/** Сессия закончилась, пока панель была открыта: после обновления появится форма входа. */
export function SessionEnded() {
  const router = useRouter();
  useEffect(() => router.refresh(), [router]);
  return null;
}

export function Heading({ children }: { children: React.ReactNode }) {
  return <h1 className="font-display text-2xl leading-tight font-bold sm:text-3xl">{children}</h1>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="mt-6 rounded-xl bg-card px-6 py-16 text-center text-muted">{children}</p>;
}

export function Tabs({ label, current, items }: {
  label: string;
  current: string;
  items: { key: string; href: string; label: string; count?: number }[];
}) {
  return (
    <nav aria-label={label} className="-mx-1 mt-6 flex gap-2 overflow-x-auto p-1">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          prefetch={false}
          aria-current={item.key === current ? "page" : undefined}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-4 font-medium whitespace-nowrap text-muted hover:text-fg aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-on-primary"
        >
          {item.label}
          {item.count !== undefined && <span className="text-sm tabular-nums">{item.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** href получает номер страницы. */
export function Pager({ page, hasMore, href }: { page: number; hasMore: boolean; href: (page: number) => string }) {
  const { t } = usePreferences();
  if (page === 1 && !hasMore) return null;
  return (
    <div className="mt-6 flex gap-3">
      {page > 1 && (
        <Link href={href(page - 1)} prefetch={false} className="btn btn-ghost">
          {t.admin.previous}
        </Link>
      )}
      {hasMore && (
        <Link href={href(page + 1)} prefetch={false} className="btn btn-ghost">
          {t.admin.more}
        </Link>
      )}
    </div>
  );
}
