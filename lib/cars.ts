import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Prisma, VehicleMediaType } from "@/generated/prisma/client";
import { getDb } from "./db";
import { DEMO_CARS } from "./demo-cars";
import type { CarCard, CarDetails, CarList, Lang, PublicStatus, VehicleStatus } from "./types";

/** Сбрасывается, когда администратор меняет статус объявления. */
export const CARS_TAG = "cars";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID.test(value);

const demoAllowed = process.env.NODE_ENV !== "production" || process.env.DEMO_CATALOG === "1";
export const photoUrl = (id: string) => `/listing-photos/${id}`;
export const carPhotoUrl = (id: string) => `/car-photos/${id}`;
export const CAR_PHOTO_TYPES = ["PHOTO_EXTERIOR", "PHOTO_INTERIOR"] satisfies VehicleMediaType[];

/** Незакрытая бронь автомобиля: по правилу базы она не больше одной. */
export const openBooking = {
  where: { status: { in: ["PAYMENT_LOCK", "ACTIVE"] } },
  select: { status: true, lockExpiresAt: true, bookingExpiresAt: true },
} satisfies Prisma.Vehicle$bookingsArgs;

/** Открытая бронь объявления частного продавца: оплаченная или ещё ожидающая оплаты. */
export const openDeposits = {
  where: { kind: "DEPOSIT", status: { in: ["PENDING", "PAID"] } },
  orderBy: { expiresAt: "desc" },
  take: 3,
  select: { status: true, expiresAt: true },
} satisfies Prisma.PrivateListing$paymentsArgs;

/** Статус объявления на сайте с учётом брони покупателя. */
export function listingStatus(payments: { status: string; expiresAt: Date }[]): PublicStatus {
  const now = new Date();
  const live = payments.filter((payment) => payment.expiresAt > now);
  if (live.some((payment) => payment.status === "PAID")) return "RESERVED";
  if (live.some((payment) => payment.status === "PENDING")) return "LOCKED_FOR_PAYMENT";
  return "IN_STOCK";
}

/** Бронь меняет статус на сайте сама и сама же истекает: в таблице vehicles остаётся статус, который задал администратор. */
export function currentStatus(car: { status: VehicleStatus; bookings: Prisma.BookingGetPayload<typeof openBooking>[] }): VehicleStatus {
  if (car.status !== "IN_STOCK" && car.status !== "IN_TRANSIT") return car.status;
  const [booking] = car.bookings;
  const now = new Date();
  if (booking?.status === "ACTIVE" && booking.bookingExpiresAt && booking.bookingExpiresAt > now) return "RESERVED";
  if (booking?.status === "PAYMENT_LOCK" && booking.lockExpiresAt > now) return "LOCKED_FOR_PAYMENT";
  return car.status;
}

// Поля перечислены явно: финансы и VIN на публичные страницы не попадают.
const vehicleSelect = {
  id: true, brand: true, model: true, year: true, engineType: true, engineVolume: true,
  transmission: true, driveType: true, mileageKm: true, trimName: true, priceUsd: true,
  discountUsd: true, depositAmountUsd: true, status: true, isHotDeal: true,
  branch: { select: { city: true, phone: true } },
  media: {
    where: { type: { in: CAR_PHOTO_TYPES } },
    orderBy: { sortOrder: "asc" },
    select: { url: true },
  },
  bookings: openBooking,
  logistics: { select: { currentStage: true, estimatedArrivalDate: true } },
} satisfies Prisma.VehicleSelect;

const listingSelect = {
  id: true, brand: true, model: true, year: true, engineType: true, transmission: true, driveType: true,
  mileageKm: true, priceUsd: true, city: true,
  photos: { orderBy: { sortOrder: "asc" }, select: { id: true } },
  payments: openDeposits,
} satisfies Prisma.PrivateListingSelect;

/** В каталоге только одобренные объявления с оплаченным размещением. */
const publicListing = { status: "approved", publishedAt: { not: null } } satisfies Prisma.PrivateListingWhereInput;

function fromVehicle(v: Prisma.VehicleGetPayload<{ select: typeof vehicleSelect }>): CarCard {
  return {
    id: v.id,
    source: "dealer",
    city: v.branch.city,
    brand: v.brand,
    model: v.model,
    year: v.year,
    engine: v.engineType,
    engineVolume: Number(v.engineVolume),
    gearbox: v.transmission,
    drive: v.driveType,
    mileageKm: v.mileageKm,
    trim: v.trimName,
    priceUsd: Number(v.priceUsd),
    discountUsd: Number(v.discountUsd),
    depositUsd: Number(v.depositAmountUsd),
    status: currentStatus(v) as PublicStatus,
    isHotDeal: v.isHotDeal,
    image: v.media[0]?.url ?? null,
    stage: v.logistics?.currentStage ?? null,
    eta: v.logistics?.estimatedArrivalDate?.toISOString().slice(0, 10) ?? null,
  };
}

function fromListing(l: Prisma.PrivateListingGetPayload<{ select: typeof listingSelect }>): CarCard {
  return {
    id: l.id,
    source: "private",
    city: l.city,
    brand: l.brand,
    model: l.model,
    year: l.year,
    engine: l.engineType,
    engineVolume: null,
    gearbox: l.transmission,
    drive: l.driveType,
    mileageKm: l.mileageKm,
    trim: null,
    priceUsd: Number(l.priceUsd),
    discountUsd: 0,
    depositUsd: 0,
    status: listingStatus(l.payments),
    isHotDeal: false,
    image: l.photos[0] ? photoUrl(l.photos[0].id) : null,
    stage: null,
    eta: null,
  };
}

/** Автомобили салона и одобренные объявления частных продавцов. */
export async function getCars(): Promise<CarList> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CARS_TAG);

  const loadStock = async (): Promise<CarList> => {
    const db = getDb();
    const rows = await db.vehicle.findMany({
      where: { status: { not: "SOLD" } },
      orderBy: [{ isHotDeal: "desc" }, { createdAt: "desc" }],
      take: 200,
      select: vehicleSelect,
    });
    const isDemo = demoAllowed && rows.length === 0 && (await db.vehicle.count()) === 0;
    return { cars: isDemo ? DEMO_CARS : rows.map(fromVehicle), isDemo, failed: false };
  };
  const loadListings = async () => {
    const rows = await getDb().privateListing.findMany({
      where: publicListing,
      orderBy: { publishedAt: "desc" },
      take: 200,
      select: listingSelect,
    });
    return rows.map(fromListing);
  };

  const [stock, listings] = await Promise.all([
    loadStock().catch((error): CarList => {
      console.error("Склад недоступен:", error);
      return { cars: [], isDemo: false, failed: true };
    }),
    loadListings().catch((error) => {
      console.warn("Объявления недоступны. Применена ли миграция 2_private_listings?", error.code ?? error);
      return [];
    }),
  ]);
  return { ...stock, cars: [...stock.cars, ...listings] };
}

/** Опции хранятся как { ru: [...], ky: [...] }; при другой форме раздел не показываем. */
function readOptions(json: Prisma.JsonValue): Record<Lang, string[]> | null {
  if (!json || typeof json !== "object" || Array.isArray(json)) return null;
  const list = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item) => typeof item === "string") : []);
  const ru = list(json.ru);
  const kg = list(json.ky);
  return ru.length ? { ru, kg: kg.length ? kg : ru, en: ru } : null;
}

/** null: автомобиля нет, он продан или объявление не одобрено. */
export async function getCar(id: string): Promise<CarDetails | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CARS_TAG);

  if (!isUuid(id)) {
    const demo = DEMO_CARS.find((car) => car.id === id);
    if (!demo || !(await getCars()).isDemo) return null;
    return {
      ...demo, images: demo.image ? [demo.image] : [], generation: null, body: null, color: null,
      options: null, description: null, sellerName: null, phone: null, whatsapp: null, isDemo: true,
    };
  }

  const db = getDb();
  const vehicle = await db.vehicle.findFirst({
    where: { id, status: { not: "SOLD" } },
    select: { ...vehicleSelect, generation: true, bodyType: true, colorRu: true, colorKy: true, specsJson: true, whatsapp: true },
  });
  if (vehicle) {
    return {
      ...fromVehicle(vehicle),
      images: vehicle.media.map((m) => m.url),
      generation: vehicle.generation,
      body: vehicle.bodyType,
      color: { ru: vehicle.colorRu, kg: vehicle.colorKy, en: vehicle.colorRu },
      options: readOptions(vehicle.specsJson),
      description: null,
      sellerName: null,
      phone: vehicle.branch.phone,
      whatsapp: vehicle.whatsapp ?? vehicle.branch.phone,
      isDemo: false,
    };
  }

  const listing = await db.privateListing.findFirst({
    where: { id, ...publicListing },
    select: { ...listingSelect, description: true, sellerName: true, phone: true, whatsapp: true },
  });
  if (!listing) return null;
  return {
    ...fromListing(listing),
    images: listing.photos.map((photo) => photoUrl(photo.id)),
    generation: null,
    body: null,
    color: null,
    options: null,
    description: listing.description,
    sellerName: listing.sellerName,
    phone: listing.phone,
    whatsapp: listing.whatsapp ?? listing.phone,
    isDemo: false,
  };
}
