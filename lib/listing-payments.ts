import "server-only";
import type { ListingPaymentKind, Prisma } from "@/generated/prisma/client";
import { BOOKING_PRICE_KGS, LISTING_PRICE_KGS } from "./catalog";
import { photoUrl } from "./cars";
import { getDb } from "./db";
import type { BookingState, MyListing, PaymentError } from "./types";

// Оплаты по объявлениям частных продавцов через Finik:
// PLACEMENT: продавец платит за размещение после одобрения, и только тогда объявление попадает в каталог;
// DEPOSIT: покупатель бронирует объявление, как автомобиль салона: 15 минут на оплату, затем 48 часов брони.

const LOCK_MS = 15 * 60 * 1000;
const BOOKING_MS = 48 * 60 * 60 * 1000;

export const listingPrice = (kind: ListingPaymentKind) => (kind === "PLACEMENT" ? LISTING_PRICE_KGS : BOOKING_PRICE_KGS);

/** Блокирует объявление до конца транзакции: две оплаты одного объявления идут по очереди. */
const lockListing = (tx: Prisma.TransactionClient, id: string) =>
  tx.$queryRaw`SELECT 1 FROM "private_listings" WHERE "id" = ${id}::uuid FOR UPDATE`;

type Started = { ok: true; id: string; title: string; amount: number } | { ok: false; error: PaymentError };

/** Создаёт ожидающую оплату. Сумму и право платить определяет сервер. */
export async function startListingPayment(listingId: string, userId: string, kind: ListingPaymentKind): Promise<Started> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + LOCK_MS);
  const amountKgs = listingPrice(kind);
  return getDb().$transaction(async (tx): Promise<Started> => {
    await lockListing(tx, listingId);
    const listing = await tx.privateListing.findUnique({
      where: { id: listingId },
      select: { status: true, sellerId: true, publishedAt: true, brand: true, model: true, year: true },
    });
    if (!listing || listing.status !== "approved") return { ok: false, error: "demo" };
    const title = `${listing.brand} ${listing.model} ${listing.year}`;

    if (kind === "PLACEMENT") {
      if (listing.sellerId !== userId) return { ok: false, error: "demo" };
      if (listing.publishedAt) return { ok: false, error: "paid" };
    } else {
      if (!listing.publishedAt) return { ok: false, error: "demo" };
      if (listing.sellerId === userId) return { ok: false, error: "own" };
      const open = await tx.listingPayment.findMany({
        where: { listingId, kind: "DEPOSIT", status: { in: ["PENDING", "PAID"] }, expiresAt: { gt: now } },
        select: { id: true, userId: true, status: true },
      });
      if (open.some((payment) => payment.status === "PAID" || payment.userId !== userId)) return { ok: false, error: "taken" };
      // Покупатель вернулся к своей неоплаченной брони: продлеваем её.
      const mine = open[0];
      if (mine) {
        await tx.listingPayment.update({ where: { id: mine.id }, data: { expiresAt } });
        return { ok: true, id: mine.id, title, amount: amountKgs };
      }
    }
    const { id } = await tx.listingPayment.create({
      data: { listingId, userId, kind, amountKgs, expiresAt },
      select: { id: true },
    });
    return { ok: true, id, title, amount: amountKgs };
  });
}

/** Платёж не открылся у Finik: освобождаем объявление. */
export const cancelListingPayment = (id: string) =>
  getDb().listingPayment.updateMany({ where: { id, status: "PENDING", paidAt: null }, data: { expiresAt: new Date() } });

/**
 * Записывает оплату по уведомлению Finik. Повторное уведомление ничего не меняет.
 * Если оказать услугу уже нельзя (объявление оплачено или занято другим), платёж помечается на возврат.
 * false: такого платежа нет.
 */
export async function confirmListingPayment(paymentId: string, gatewayTransactionId: string, amountKgs: number): Promise<boolean> {
  const now = new Date();
  return getDb().$transaction(async (tx) => {
    const found = await tx.listingPayment.findUnique({ where: { id: paymentId }, select: { listingId: true } });
    if (!found) return false;
    await lockListing(tx, found.listingId);
    const payment = await tx.listingPayment.findUniqueOrThrow({
      where: { id: paymentId },
      select: {
        kind: true, status: true, amountKgs: true, gatewayTransactionId: true, listingId: true,
        listing: { select: { status: true, publishedAt: true } },
      },
    });
    if (payment.gatewayTransactionId) return true;
    if (await tx.listingPayment.findUnique({ where: { gatewayTransactionId }, select: { id: true } })) return true;

    let ok = payment.status === "PENDING" && amountKgs >= payment.amountKgs && payment.listing.status === "approved";
    if (payment.kind === "PLACEMENT") {
      // Администратор мог опубликовать объявление вручную, пока уведомление шло: это та же оплата, не лишняя.
      const paidBefore = await tx.listingPayment.findFirst({
        where: { listingId: payment.listingId, kind: "PLACEMENT", status: "PAID", id: { not: paymentId } },
        select: { id: true },
      });
      ok &&= !paidBefore;
      if (ok && !payment.listing.publishedAt) {
        await tx.privateListing.update({ where: { id: payment.listingId }, data: { publishedAt: now } });
      }
    } else if (ok) {
      // Пока покупатель платил, бронь могли оформить другие.
      const other = await tx.listingPayment.findFirst({
        where: {
          listingId: payment.listingId, kind: "DEPOSIT", id: { not: paymentId }, expiresAt: { gt: now },
          OR: [{ status: "PAID" }, { status: "PENDING" }],
        },
        select: { status: true },
      });
      ok = !other;
    }
    await tx.listingPayment.update({
      where: { id: paymentId },
      data: {
        gatewayTransactionId, paidAt: now, status: ok ? "PAID" : "REFUND",
        ...(payment.kind === "DEPOSIT" && ok && { expiresAt: new Date(now.getTime() + BOOKING_MS) }),
      },
    });
    if (!ok) console.warn(`Finik: оплата ${paymentId} (${amountKgs} сом) пришла, но не применена. Нужен возврат.`);
    return true;
  });
}

/** Оплата для страницы после Finik. Чужую не показываем. */
export async function getListingPayment(id: string, userId: string): Promise<BookingState | null> {
  const row = await getDb().listingPayment.findFirst({
    where: { id, userId },
    select: {
      kind: true, status: true, expiresAt: true, listingId: true, gatewayTransactionId: true,
      listing: { select: { brand: true, model: true, year: true } },
    },
  });
  if (!row) return null;
  const { brand, model, year } = row.listing;
  const live = row.expiresAt > new Date();
  const state =
    row.status === "REFUND" ? "refund"
    : row.status === "PAID" ? (row.kind === "PLACEMENT" || live ? "paid" : "expired")
    : live ? "waiting" : "expired";
  return {
    kind: row.kind === "PLACEMENT" ? "placement" : "deposit",
    carId: row.listingId,
    title: `${brand} ${model} ${year}`,
    state,
    receiptId: row.gatewayTransactionId ? id : null,
  };
}

/** Объявления продавца для личного кабинета. */
export async function getMyListings(sellerId: string): Promise<MyListing[]> {
  const rows = await getDb().privateListing.findMany({
    where: { sellerId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true, status: true, brand: true, model: true, year: true, priceUsd: true, publishedAt: true, createdAt: true,
      photos: { orderBy: { sortOrder: "asc" }, take: 1, select: { id: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    title: `${row.brand} ${row.model} ${row.year}`,
    priceUsd: Number(row.priceUsd),
    status: row.status,
    published: row.publishedAt !== null,
    createdAt: row.createdAt.toISOString().slice(0, 10),
    image: row.photos[0] ? photoUrl(row.photos[0].id) : null,
  }));
}
