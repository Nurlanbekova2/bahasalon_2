import { io } from "next/cache";
import { Suspense } from "react";
import { AuthForm } from "@/components/account";
import { FormSkeleton } from "@/components/skeletons";
import { SellForm } from "@/components/sell-form";
import { getUser } from "@/lib/auth";
import { pageMetadata } from "@/lib/metadata";
import { citiesOf, getBranches } from "@/lib/site";

export const metadata = pageMetadata("sell");

async function Content() {
  // Срок сессии сверяется с текущим временем, заранее это посчитать нельзя.
  await io();
  const [user, branches] = await Promise.all([getUser(), getBranches()]);
  return user ? <SellForm user={user} cities={citiesOf(branches)} /> : <AuthForm next="/sell" />;
}

export default function Page() {
  return (
    <Suspense fallback={<FormSkeleton fields={8} />}>
      <Content />
    </Suspense>
  );
}
