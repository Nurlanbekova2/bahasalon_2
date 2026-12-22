import { io } from "next/cache";
import { Suspense } from "react";
import { DocumentSkeleton } from "@/components/skeletons";
import { PaymentResult } from "@/components/payment";
import { getClientId } from "@/lib/auth";
import { getBooking } from "@/lib/bookings";
import { isUuid } from "@/lib/cars";
import { getListingPayment } from "@/lib/listing-payments";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Оплата: Баха 777", robots: { index: false } };

/** Сюда Finik возвращает покупателя. Результат читаем из базы, а не из адреса. */
async function Content({ searchParams }: PageProps<"/payment">) {
  await io();
  const { booking, listing } = await searchParams;
  const userId = await getClientId();
  const found = !userId ? null
    : typeof booking === "string" && isUuid(booking) ? await getBooking(booking, userId)
    : typeof listing === "string" && isUuid(listing) ? await getListingPayment(listing, userId)
    : null;
  return <PaymentResult booking={found} />;
}

export default function Page(props: PageProps<"/payment">) {
  return (
    <Suspense fallback={<DocumentSkeleton />}>
      <Content {...props} />
    </Suspense>
  );
}
