import { io } from "next/cache";
import { Suspense } from "react";
import { getAdmin } from "@/lib/auth";
import { SessionEnded } from "./admin-shell";

async function Guard({ load }: { load: () => Promise<React.ReactNode> }) {
  await io();
  return (await getAdmin()) ? load() : <SessionEnded />;
}

/** Раздел панели: load вызывается, только если администратор вошёл. */
export function AdminPage({ load }: { load: () => Promise<React.ReactNode> }) {
  return (
    <Suspense fallback={<div className="h-9 w-56 animate-pulse rounded-lg bg-card" />}>
      <Guard load={load} />
    </Suspense>
  );
}
