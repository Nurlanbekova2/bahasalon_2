import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/skeletons";
import { Account, AuthForm } from "@/components/account";
import { getClientId, getUser, safeNext } from "@/lib/auth";
import { getMyListings } from "@/lib/listing-payments";
import { getMyReceipts } from "@/lib/receipts";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = { ...pageMetadata("account"), robots: { index: false } };

async function Content({ searchParams }: PageProps<"/account">) {
  // Срок сессии сверяется с текущим временем, заранее это посчитать нельзя.
  await io();
  const params = await searchParams;
  const next = safeNext(params.next);
  const user = await getUser();
  if (user && next !== "/account") redirect(next);
  if (!user) return <AuthForm next={next} googleFailed={params.google === "error"} />;
  const userId = await getClientId();
  const [listings, receipts] = userId
    ? await Promise.all([
        getMyListings(userId).catch((error) => {
          console.error("Объявления продавца не загружены. Применена ли миграция 6_listing_payments?", error);
          return [];
        }),
        getMyReceipts(userId).catch((error) => {
          console.error("Чеки не загружены:", error);
          return [];
        }),
      ])
    : [[], []];
  return <Account user={user} listings={listings} receipts={receipts} />;
}

export default function Page(props: PageProps<"/account">) {
  return (
    <Suspense fallback={<FormSkeleton fields={3} />}>
      <Content {...props} />
    </Suspense>
  );
}
