import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { BOOKING_PRICE_KGS } from "./catalog";
import { getDb } from "./db";
import { getRate } from "./site";
import type { BookingState } from "./types";

const LOCK_MS = 15 * 60 * 1000;
const BOOKING_MS = 48 * 60 * 60 * 1000;
/** На случай, если курс сейчас не узнать: сумма в долларах нужна только для отчётов. */
const FALLBACK_RATE = 87.5;
const OPEN = ["PAYMENT_LOCK", "ACTIVE"] as const;

/** Снимает просроченные брони автомобиля. Новую бронь база примет, только когда нет открытой. */
const expire = (tx: Prisma.TransactionClient, vehicleId: string, now: Date) =>
  tx.booking.updateMany({
    where: {
      vehicleId,
      OR: [
        { status: "PAYMENT_LOCK", lockExpiresAt: { lte: now } },
        { status: "ACTIVE", bookingExpiresAt: { lte: now } },
      ],
    },
    data: { status: "EXPIRED" },
  });

/** Держит автомобиль за клиентом, пока он платит. null: машина занята или её уже нет. */
export async function holdCar(vehicleId: string, clientId: string): Promise<{ id: string; title: string } | null> {
  const now = new Date();
  const lockExpiresAt = new Date(now.getTime() + LOCK_MS);
  try {
    return await getDb().$transaction(async (tx) => {
      const car = await tx.vehicle.findFirst({
        where: { id: vehicleId, status: { in: ["IN_STOCK", "IN_TRANSIT"] } },
        select: { brand: true, model: true, year: true },
      });
      if (!car) return null;
      const title = `${car.brand} ${car.model} ${car.year}`;
      await expire(tx, vehicleId, now);
      // Один клиент держит без оплаты только одну машину.
      await tx.booking.updateMany({
        where: { clientId, status: "PAYMENT_LOCK", vehicleId: { not: vehicleId } },
        data: { status: "CANCELLED" },
      });
      const open = await tx.booking.findFirst({ where: { vehicleId, status: { in: [...OPEN] } }, select: { id: true } });
      if (!open) {
        const { id } = await tx.booking.create({
          data: { vehicleId, clientId, status: "PAYMENT_LOCK", lockExpiresAt },
          select: { id: true },
        });
        return { id, title };
      }
      // Клиент вернулся к своей неоплаченной брони: продлеваем её.
      const { count } = await tx.booking.updateMany({
        where: { id: open.id, clientId, status: "PAYMENT_LOCK" },
        data: { lockExpiresAt },
      });
      return count ? { id: open.id, title } : null;
    });
  } catch (error) {
    // Двое нажали одновременно: уникальный индекс пропустил первого.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return null;
    throw error;
  }
}

export const releaseCar = (id: string) =>
  getDb().booking.updateMany({ where: { id, status: "PAYMENT_LOCK" }, data: { status: "CANCELLED" } });

/**
 * Записывает оплату и включает бронь на 48 часов. Повторное уведомление ничего не меняет.
 * Если платёж пришёл, когда машину уже занял другой, деньги записываются, а менеджер получает заявку на возврат.
 */
export async function confirmPayment(bookingId: string, gatewayTransactionId: string, amountKgs: number): Promise<boolean> {
  const rate = (await getRate())?.value ?? FALLBACK_RATE;
  const now = new Date();
  return getDb().$transaction(async (tx) => {
    // Одновременные уведомления об одной брони обрабатываем по очереди.
    await tx.$queryRaw`SELECT 1 FROM "bookings" WHERE "id" = ${bookingId}::uuid FOR UPDATE`;
    if (await tx.transaction.findUnique({ where: { gatewayTransactionId }, select: { id: true } })) return true;
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      select: {
        status: true, transactionId: true, vehicleId: true, clientId: true,
        vehicle: { select: { branchId: true, status: true } },
        client: { select: { fullName: true, phone: true, email: true } },
      },
    });
    if (!booking) return false;
    const { vehicleId, clientId, vehicle, client } = booking;

    let free = !booking.transactionId && vehicle.status !== "SOLD";
    if (free && booking.status !== "PAYMENT_LOCK") {
      await expire(tx, vehicleId, now);
      free = !(await tx.booking.findFirst({ where: { vehicleId, status: { in: [...OPEN] } }, select: { id: true } }));
    }
    const until = new Date(now.getTime() + BOOKING_MS);
    const payment = await tx.transaction.create({
      data: {
        branchId: vehicle.branchId, vehicleId, clientId, type: "INCOME", category: "BOOKING_DEPOSIT", status: "SUCCEEDED",
        paymentMethod: "QR_ELQR", gatewayTransactionId, amountKgs, appliedExchangeRate: rate,
        amountUsd: Math.max(0.01, amountKgs / rate).toFixed(2),
        comment: free ? "Бронь на сайте, Finik" : "Бронь на сайте, Finik. Нужен возврат",
      },
      select: { id: true },
    });
    if (!booking.transactionId) {
      await tx.booking.update({
        where: { id: bookingId },
        data: { transactionId: payment.id, ...(free && { status: "ACTIVE", bookingExpiresAt: until }) },
      });
    }
    await tx.lead.create({
      data: {
        branchId: vehicle.branchId, clientId, vehicleId, leadType: "BUY_REQUEST",
        notes: [
          free
            ? `Бронь оплачена через Finik: ${amountKgs} сом. Действует 48 часов.`
            : `Нужен возврат: клиент оплатил бронь через Finik (${amountKgs} сом), но она уже оплачена или автомобиль занят.`,
          `Клиент: ${client.fullName}, ${client.phone ?? client.email}`,
          `Номер платежа Finik: ${gatewayTransactionId}`,
        ].join("\n"),
      },
    });
    return true;
  });
}

export const isPaidEnough = (amount: unknown): amount is number => Number(amount) >= BOOKING_PRICE_KGS;

/** Бронь для страницы после оплаты. Чужую не показываем. */
export async function getBooking(id: string, clientId: string): Promise<BookingState | null> {
  const row = await getDb().booking.findFirst({
    where: { id, clientId },
    select: {
      status: true, transactionId: true, lockExpiresAt: true, bookingExpiresAt: true, vehicleId: true,
      vehicle: { select: { brand: true, model: true, year: true } },
    },
  });
  if (!row) return null;
  const { brand, model, year } = row.vehicle;
  const now = new Date();
  const waiting = row.status === "PAYMENT_LOCK" && row.lockExpiresAt > now;
  const active = row.status === "ACTIVE" && row.bookingExpiresAt !== null && row.bookingExpiresAt > now;
  return {
    kind: "booking",
    receiptId: row.transactionId,
    carId: row.vehicleId,
    title: `${brand} ${model} ${year}`,
    state: active ? "paid" : waiting ? "waiting" : row.transactionId && !row.bookingExpiresAt ? "refund" : "expired",
  };
}
