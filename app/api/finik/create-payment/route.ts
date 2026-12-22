import { revalidateTag } from "next/cache";
import { getClientId } from "@/lib/auth";
import { holdCar, releaseCar } from "@/lib/bookings";
import { CARS_TAG, isUuid } from "@/lib/cars";
import { BOOKING_PRICE_KGS } from "@/lib/catalog";
import { createFinikPayment } from "@/lib/finik";
import { isLimited } from "@/lib/rate-limit";
import type { PaymentError } from "@/lib/types";

const HOUR_MS = 60 * 60 * 1000;
const fail = (error: PaymentError, status: number) => Response.json({ error }, { status });

/** Кнопка «Оплатить». Сумму и покупателя определяет сервер, из браузера приходит только автомобиль. */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const carId = String(body?.workId ?? "");
    if (!isUuid(carId)) return fail("demo", 400);
    const userId = await getClientId();
    if (!userId) return fail("auth", 401);
    if (isLimited(`payment:${userId}`, 20, HOUR_MS)) return fail("limit", 429);

    const booking = await holdCar(carId, userId);
    if (!booking) return fail("taken", 409);
    try {
      const paymentUrl = await createFinikPayment({
        amount: BOOKING_PRICE_KGS, workId: booking.id, userId, description: `Бронь: ${booking.title}`,
      });
      return Response.json({ success: true, paymentUrl, amount: BOOKING_PRICE_KGS });
    } catch (error) {
      await releaseCar(booking.id);
      throw error;
    } finally {
      revalidateTag(CARS_TAG, { expire: 0 });
    }
  } catch (error) {
    console.error("Платёж не создан:", error);
    return fail("unavailable", 500);
  }
}
