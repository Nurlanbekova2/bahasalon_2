"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import { useState, useTransition } from "react";
import { setUserActive } from "@/app/admin/actions";
import type { AdminUser, Paged } from "@/lib/types";
import { Empty, Heading, Pager } from "./admin-shell";
import { usePreferences } from "./preferences";

function User({ user }: { user: AdminUser }) {
  const { t } = usePreferences();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const toggle = () =>
    startTransition(async () => {
      setFailed(false);
      setFailed(!(await setUserActive(user.id, !user.isActive).catch(() => false)));
    });
  return (
    <li className="grid items-center gap-x-6 gap-y-3 border-t border-line py-4 first:border-t-0 sm:grid-cols-[1fr_auto]">
      <div className="min-w-0">
        <p className="font-semibold break-words">
          {user.fullName}
          {!user.isActive && <span className="ml-3 text-sm font-medium text-danger">{t.admin.users.blocked}</span>}
        </p>
        <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          <a href={user.phone ? `tel:${user.phone}` : `mailto:${user.email}`} className="break-all text-fg underline underline-offset-4">
            {user.phone ?? user.email}
          </a>
          <span className="tabular-nums">
            {t.admin.users.registered}: {user.at}
          </span>
        </p>
        {failed && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {t.admin.errors.failed}
          </p>
        )}
      </div>
      <button type="button" disabled={pending} onClick={toggle} className="btn btn-ghost min-h-11! py-2! text-sm disabled:opacity-70">
        {user.isActive ? t.admin.users.block : t.admin.users.unblock}
      </button>
    </li>
  );
}

export function UserList({ data, query }: { data: Paged<AdminUser>; query: string }) {
  const { t } = usePreferences();
  const u = t.admin.users;
  return (
    <>
      <Heading>{u.title}</Heading>
      <Form action="/admin/users" prefetch={false} className="mt-6 flex max-w-xl gap-3">
        <input
          key={query}
          name="q"
          type="search"
          defaultValue={query}
          aria-label={u.search}
          placeholder={u.search}
          maxLength={100}
          className="field min-w-0"
        />
        <button type="submit" className="btn btn-primary">
          <Search size={18} aria-hidden />
          {u.find}
        </button>
      </Form>
      {data.items.length > 0 ? (
        <ul className="mt-6 rounded-xl bg-card px-5 py-1 sm:px-6">
          {data.items.map((user) => (
            <User key={user.id} user={user} />
          ))}
        </ul>
      ) : (
        <Empty>{query ? u.notFound : u.empty}</Empty>
      )}
      <Pager
        page={data.page}
        hasMore={data.hasMore}
        href={(page) => `/admin/users?${new URLSearchParams({ q: query, page: String(page) })}`}
      />
    </>
  );
}
