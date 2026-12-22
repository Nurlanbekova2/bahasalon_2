"use client";

import Link from "next/link";
import { fill } from "@/app/i18n";
import { formatNumber } from "@/lib/format";
import type { AdminDashboard } from "@/lib/types";
import { EventList } from "./admin-history";
import { Heading } from "./admin-shell";
import { usePreferences } from "./preferences";

function Panel({ title, href, empty, children }: { title: string; href: string; empty: string | null; children: React.ReactNode }) {
  const { t } = usePreferences();
  return (
    <section className="rounded-xl bg-card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        <Link href={href} prefetch={false} className="shrink-0 text-sm text-muted underline underline-offset-4 hover:text-fg">
          {t.admin.seeAll}
        </Link>
      </div>
      {empty ? <p className="mt-4 text-muted">{empty}</p> : children}
    </section>
  );
}

const ROW = "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-line py-3 first:border-t-0";

export function Dashboard({ data }: { data: AdminDashboard }) {
  const { t, lang, money } = usePreferences();
  const d = t.admin.dashboard;
  const tiles = [
    { label: d.pending, value: data.pending, href: "/admin/listings" },
    { label: d.newLeads, value: data.newLeads, href: "/admin/listings?status=leads" },
    { label: d.approved, value: data.approved, href: "/admin/listings?status=approved" },
    { label: d.users, value: data.users, href: "/admin/users", note: fill(d.week, { count: data.usersThisWeek }) },
  ];
  return (
    <>
      <Heading>{t.admin.nav.dashboard}</Heading>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <Link
              href={tile.href}
              prefetch={false}
              className="block h-full rounded-xl border border-line bg-card p-4 transition-colors hover:border-muted sm:p-5"
            >
              <span className="block text-3xl font-bold tabular-nums sm:text-4xl">{formatNumber(tile.value, lang)}</span>
              <span className="mt-2 block text-sm break-words text-muted sm:text-base">{tile.label}</span>
              {tile.note && <span className="mt-1 block text-sm text-muted">{tile.note}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-2">
        <Panel title={d.waiting} href="/admin/listings" empty={data.waiting.length ? null : d.waitingEmpty}>
          <ul className="mt-2">
            {data.waiting.map((item) => (
              <li key={item.id} className={ROW}>
                <span className="min-w-0 break-words">
                  <strong className="font-semibold">{item.title}</strong>, {money(item.priceUsd)}
                </span>
                <span className="text-sm text-muted">
                  {item.seller}, {item.at}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={d.recentUsers} href="/admin/users" empty={data.recentUsers.length ? null : t.admin.users.empty}>
          <ul className="mt-2">
            {data.recentUsers.map((user) => (
              <li key={user.id} className={ROW}>
                <span className="min-w-0 break-words">
                  <strong className="font-semibold">{user.fullName}</strong>, {user.phone ?? user.email}
                </span>
                <span className="text-sm text-muted">{user.at}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="xl:col-span-2">
          <Panel title={d.events} href="/admin/history" empty={data.events.length ? null : t.admin.history.empty}>
            <EventList events={data.events} />
          </Panel>
        </div>
      </div>
    </>
  );
}
