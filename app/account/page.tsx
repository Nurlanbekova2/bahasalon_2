import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Account, AuthForm } from "@/components/account";
import { getUser } from "@/lib/auth";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = { ...pageMetadata("account"), robots: { index: false } };

async function Content() {
  // Срок сессии сверяется с текущим временем, заранее это посчитать нельзя.
  await io();
  const user = await getUser();
  return user ? <Account user={user} /> : <AuthForm />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <Content />
    </Suspense>
  );
}
