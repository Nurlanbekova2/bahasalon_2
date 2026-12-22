import { revalidateTag } from "next/cache";
import { confirmPayment, isPaidEnough } from "@/lib/bookings";
import { CARS_TAG, isUuid } from "@/lib/cars";
import { type FinikWebhook, isFinikWebhook } from "@/lib/finik";
import { confirmListingPayment } from "@/lib/listing-payments";

const fail = (error: string, status: number) => {
  console.error("Уведомление Finik отклонено:", error);
  return Response.json({ error }, { status });
};

/** Сюда Finik сообщает о результате оплаты. Только это уведомление включает бронь, адресу страницы после оплаты не верим. */
export async function POST(request: Request) {
  const body: (FinikWebhook & Record<string, unknown>) | null = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("Invalid body", 400);
  if (!isFinikWebhook(request, body)) return fail("Invalid signature", 401);

  try {
    const raw = body.data?.metadata;
    const metadata = typeof raw === "string" ? JSON.parse(raw) : raw;
    const bookingId = String(metadata?.workId ?? "");
    if (body.status?.toUpperCase() !== "SUCCEEDED") {
      // Бронь не трогаем: клиент может оплатить ещё раз, а через 15 минут она снимется сама.
      console.warn(`Оплата Finik не прошла: бронь ${bookingId}, статус ${body.status}`);
      return Response.json({ success: true });
    }
    if (!isUuid(bookingId) || !body.transactionId) return fail("Missing metadata", 400);
    if (metadata?.kind === "listing") {
      // Объявление: сумму сверяет confirmListingPayment, недоплата уходит на возврат.
      const amount = Number(body.amount);
      if (!(amount > 0)) return fail("Invalid amount", 400);
      if (!(await confirmListingPayment(bookingId, String(body.transactionId).slice(0, 150), amount))) {
        return fail("Unknown listing payment", 404);
      }
      console.log(`Оплата Finik: объявление, платёж ${bookingId}, ${amount} сом, ${body.transactionId}`);
      revalidateTag(CARS_TAG, { expire: 0 });
      return Response.json({ success: true });
    }
    if (!isPaidEnough(body.amount)) return fail("Invalid amount", 400);
    if (!(await confirmPayment(bookingId, String(body.transactionId).slice(0, 150), Number(body.amount)))) {
      return fail("Unknown booking", 404);
    }
    console.log(`Оплата Finik: бронь ${bookingId}, ${body.amount} сом, платёж ${body.transactionId}`);
    revalidateTag(CARS_TAG, { expire: 0 });
    return Response.json({ success: true });
  } catch (error) {
    // Ответ 500: Finik пришлёт уведомление ещё раз.
    console.error("Уведомление Finik не обработано:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
