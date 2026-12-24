import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { PaymentResult } from "@/components/payment";
import { DocumentSkeleton } from "@/components/skeletons";
import { getClientId } from "@/lib/auth";
import { getBooking } from "@/lib/bookings";
import { getListingPayment } from "@/lib/listing-payments";
import { getReceipt } from "@/lib/receipts";

export const metadata: Metadata = { title: "Оплата: Баха 777", robots: { index: false } };

/** Первый id в значении: Finik может дописать к адресу возврата свои параметры через «?». */
const idIn = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.match(/[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}/i)?.[0] ?? null;

/** Сюда Finik возвращает покупателя. Результат читаем из базы, а не из адреса; после оплаты сразу показываем чек. */
async function Content({ searchParams }: PageProps<"/payment">) {
  await io();
  const params = await searchParams;
  const [bookingId, listingId] = [idIn(params.booking), idIn(params.listing)];
  const userId = await getClientId();
  const found = !userId ? null
    : bookingId ? await getBooking(bookingId, userId)
    : listingId ? await getListingPayment(listingId, userId)
    : null;
  const receipt = found?.receiptId ? await getReceipt(found.receiptId) : null;
  // Не вошёл: после входа вернём на эту же страницу.
  const login = userId ? null : bookingId ? `/payment?booking=${bookingId}` : listingId ? `/payment?listing=${listingId}` : null;
  return <PaymentResult booking={found} receipt={receipt} login={login} />;
}

export default function Page(props: PageProps<"/payment">) {
  return (
    <Suspense fallback={<DocumentSkeleton />}>
      <Content {...props} />
    </Suspense>
  );
}
