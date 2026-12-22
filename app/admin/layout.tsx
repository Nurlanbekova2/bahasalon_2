import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { AdminSkeleton } from "@/components/skeletons";
import { LoginForm } from "@/components/admin-login";
import { AdminShell } from "@/components/admin-shell";
import { getBadges } from "@/lib/admin";
import { getAdmin } from "@/lib/auth";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = { ...pageMetadata("admin"), robots: { index: false, follow: false } };

async function Panel({ children }: { children: React.ReactNode }) {
  // Срок сессии сверяется с текущим временем, заранее это посчитать нельзя.
  await io();
  if (!(await getAdmin())) return <LoginForm />;
  const { pending, newLeads } = await getBadges();
  return <AdminShell badges={{ listings: pending + newLeads }}>{children}</AdminShell>;
}

/** При переходах между разделами layout не выполняется заново, поэтому каждый раздел проверяет вход сам (AdminPage). */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Panel>{children}</Panel>
    </Suspense>
  );
}
