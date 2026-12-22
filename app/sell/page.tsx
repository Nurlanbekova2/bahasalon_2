import { io } from "next/cache";
import { Suspense } from "react";
import { AuthForm } from "@/components/account";
import { SellForm } from "@/components/sell-form";
import { getUser } from "@/lib/auth";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("sell");

async function Content() {
  // Срок сессии сверяется с текущим временем, заранее это посчитать нельзя.
  await io();
  const user = await getUser();
  return user ? <SellForm user={user} /> : <AuthForm next="/sell" />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <Content />
    </Suspense>
  );
}
