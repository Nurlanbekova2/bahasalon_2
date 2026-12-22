import { revalidateTag } from "next/cache";
import { getClientId } from "@/lib/auth";
import { CARS_TAG, isUuid } from "@/lib/cars";
import { createFinikPayment } from "@/lib/finik";
import { cancelListingPayment, startListingPayment } from "@/lib/listing-payments";
import { isLimited } from "@/lib/rate-limit";
import type { PaymentError } from "@/lib/types";

const HOUR_MS = 60 * 60 * 1000;
const fail = (error: PaymentError, status: number) => Response.json({ error }, { status });

/**
 * Оплата по объявлению частного продавца: kind PLACEMENT платит продавец за размещение после одобрения,
 * DEPOSIT платит покупатель за бронь. Сумму определяет сервер.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const listingId = String(body?.listingId ?? "");
    const kind = body?.kind === "PLACEMENT" ? "PLACEMENT" : body?.kind === "DEPOSIT" ? "DEPOSIT" : null;
    if (!isUuid(listingId) || !kind) return fail("demo", 400);
    const userId = await getClientId();
    if (!userId) return fail("auth", 401);
    if (isLimited(`payment:${userId}`, 20, HOUR_MS)) return fail("limit", 429);

    const started = await startListingPayment(listingId, userId, kind);
    if (!started.ok) return fail(started.error, 409);
    try {
      const paymentUrl = await createFinikPayment({
        amount: started.amount,
        workId: started.id,
        userId,
        kind: "listing",
        description: `${kind === "PLACEMENT" ? "Размещение объявления" : "Бронь"}: ${started.title}`,
      });
      return Response.json({ success: true, paymentUrl, amount: started.amount });
    } catch (error) {
      await cancelListingPayment(started.id);
      throw error;
    } finally {
      if (kind === "DEPOSIT") revalidateTag(CARS_TAG, { expire: 0 });
    }
  } catch (error) {
    console.error("Платёж по объявлению не создан:", error);
    return fail("unavailable", 500);
  }
}
