import "server-only";
import { getAdmin, getClientId } from "./auth";
import { getDb } from "./db";
import type { Receipt } from "./types";

// Чек выдаётся только по оплате, которую подтвердил Finik: у неё есть номер платежа Finik.
// Номер чека: id записи об оплате (listing_payments для объявлений, transactions для брони автомобиля салона).

const BISHKEK = "Asia/Bishkek";
/** «22.12.2026, 14:41» по Бишкеку. */
const stamp = (date: Date) =>
  new Intl.DateTimeFormat("ru-RU", { timeZone: BISHKEK, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);

/** Чек видят плательщик и администратор. null: чека нет или он чужой. */
export async function getReceipt(id: string): Promise<Receipt | null> {
  const [clientId, admin] = await Promise.all([getClientId(), getAdmin()]);
  if (!clientId && !admin) return null;
  const db = getDb();

  const listing = await db.listingPayment.findFirst({
    where: { id, gatewayTransactionId: { not: null }, status: { in: ["PAID", "REFUND"] }, ...(!admin && { userId: clientId! }) },
    select: {
      id: true, kind: true, status: true, amountKgs: true, gatewayTransactionId: true, paidAt: true, createdAt: true, listingId: true,
      user: { select: { fullName: true, phone: true, email: true } },
      listing: { select: { brand: true, model: true, year: true } },
    },
  });
  if (listing) {
    const { brand, model, year } = listing.listing;
    return {
      id: listing.id,
      item: listing.kind === "PLACEMENT" ? "placement" : "deposit",
      title: `${brand} ${model} ${year}`,
      carId: listing.listingId,
      amountKgs: listing.amountKgs,
      paidAt: stamp(listing.paidAt ?? listing.createdAt),
      payer: listing.user.fullName,
      contact: listing.user.phone ?? listing.user.email,
      transactionId: listing.gatewayTransactionId!,
      refund: listing.status === "REFUND",
    };
  }

  const booking = await db.transaction.findFirst({
    where: {
      id, category: "BOOKING_DEPOSIT", gatewayTransactionId: { not: null }, status: { in: ["SUCCEEDED", "REFUNDED"] },
      ...(!admin && { clientId: clientId! }),
    },
    select: {
      id: true, amountKgs: true, gatewayTransactionId: true, createdAt: true, vehicleId: true, comment: true, status: true,
      client: { select: { fullName: true, phone: true, email: true } },
      vehicle: { select: { brand: true, model: true, year: true } },
      booking: { select: { id: true } },
    },
  });
  if (!booking || !booking.vehicle) return null;
  const { brand, model, year } = booking.vehicle;
  return {
    id: booking.id,
    item: "booking",
    title: `${brand} ${model} ${year}`,
    carId: booking.vehicleId ?? "",
    amountKgs: Number(booking.amountKgs),
    paidAt: stamp(booking.createdAt),
    payer: booking.client?.fullName ?? "",
    contact: booking.client?.phone ?? booking.client?.email ?? null,
    transactionId: booking.gatewayTransactionId!,
    // Деньги за бронь, которую оформить не удалось, записаны с пометкой о возврате.
    refund: booking.status === "REFUNDED" || !booking.booking || Boolean(booking.comment?.includes("возврат")),
  };
}

/** Все чеки покупателя или продавца для личного кабинета, новые сверху. */
export async function getMyReceipts(clientId: string): Promise<Pick<Receipt, "id" | "item" | "title" | "amountKgs" | "paidAt">[]> {
  const db = getDb();
  const [listings, bookings] = await Promise.all([
    db.listingPayment.findMany({
      where: { userId: clientId, gatewayTransactionId: { not: null }, status: { in: ["PAID", "REFUND"] } },
      orderBy: { paidAt: "desc" },
      take: 50,
      select: { id: true, kind: true, amountKgs: true, paidAt: true, createdAt: true, listing: { select: { brand: true, model: true, year: true } } },
    }),
    db.transaction.findMany({
      where: { clientId, category: "BOOKING_DEPOSIT", gatewayTransactionId: { not: null }, status: { in: ["SUCCEEDED", "REFUNDED"] } },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, amountKgs: true, createdAt: true, vehicle: { select: { brand: true, model: true, year: true } } },
    }),
  ]);
  const rows = [
    ...listings.map((row) => ({
      id: row.id,
      item: row.kind === "PLACEMENT" ? ("placement" as const) : ("deposit" as const),
      title: `${row.listing.brand} ${row.listing.model} ${row.listing.year}`,
      amountKgs: row.amountKgs,
      at: row.paidAt ?? row.createdAt,
    })),
    ...bookings.map((row) => ({
      id: row.id,
      item: "booking" as const,
      title: row.vehicle ? `${row.vehicle.brand} ${row.vehicle.model} ${row.vehicle.year}` : "",
      amountKgs: Number(row.amountKgs),
      at: row.createdAt,
    })),
  ];
  return rows.sort((a, b) => b.at.getTime() - a.at.getTime()).map(({ at, ...row }) => ({ ...row, paidAt: stamp(at) }));
}
