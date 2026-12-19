"use client";

import type { Dict } from "@/app/i18n";
import type { AdminEvent, Paged } from "@/lib/types";
import { Empty, Heading, Pager } from "./admin-shell";
import { usePreferences } from "./preferences";

/** Название статуса объявления или заявки; незнакомое значение показываем как есть. */
function statusName(value: string, t: Dict): string {
  const names: Record<string, string> = { ...t.admin.status, ...t.admin.leads.stages, ...t.status, SOLD: t.admin.cars.sold };
  return names[value] ?? value;
}

export function EventList({ events }: { events: AdminEvent[] }) {
  const { t } = usePreferences();
  const actions: Record<string, string> = t.admin.history.actions;
  return (
    <ul className="mt-2">
      {events.map((event) => {
        const statuses = [event.from, event.to].filter((value) => value !== null).map((value) => statusName(value, t));
        return (
          <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-line py-3 first:border-t-0">
            <span className="min-w-0 break-words">
              <strong className="font-semibold">{actions[event.action] ?? event.action}</strong>
              {event.title && `: ${event.title}`}
              {statuses.length > 0 && <span className="text-muted"> ({statuses.join(" → ")})</span>}
            </span>
            <span className="text-sm text-muted tabular-nums">
              {event.at}, {event.who}, IP {event.ip}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function HistoryList({ data }: { data: Paged<AdminEvent> }) {
  const { t } = usePreferences();
  return (
    <>
      <Heading>{t.admin.history.title}</Heading>
      {data.items.length > 0 ? (
        <div className="mt-6 rounded-xl bg-card px-5 py-1 sm:px-6">
          <EventList events={data.items} />
        </div>
      ) : (
        <Empty>{t.admin.history.empty}</Empty>
      )}
      <Pager page={data.page} hasMore={data.hasMore} href={(page) => `/admin/history?page=${page}`} />
    </>
  );
}
