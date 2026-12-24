import "server-only";
import { headers } from "next/headers";
import type { Prisma } from "@/generated/prisma/client";
import { CAR_PHOTO_TYPES, currentStatus, isUuid, listingStatus, openBooking, openDeposits, photoUrl, PUBLIC_LISTING } from "./cars";
import { getDb } from "./db";
import type { AdminBranch, AdminCar, AdminCarForm, AdminDashboard, AdminEvent, AdminLead, AdminUser, AuditAction, Paged } from "./types";

const PAGE_SIZE = 50;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const BISHKEK_OFFSET_MS = 6 * 60 * 60 * 1000;

/** ДД.ММ.ГГГГ, ЧЧ:ММ по Бишкеку, где бы ни стоял сервер. */
function stamp(date: Date): string {
  const [day, time] = new Date(date.getTime() + BISHKEK_OFFSET_MS).toISOString().split("T");
  return `${day.split("-").reverse().join(".")}, ${time.slice(0, 5)}`;
}

export const clientIp = async () =>
  (await headers()).get("x-forwarded-for")?.split(",")[0].trim().slice(0, 45) || "unknown";

/** Запись в историю. Изменить или удалить её потом нельзя: это запрещено в самой базе. */
export async function writeAudit(
  db: Pick<Prisma.TransactionClient, "auditLog">,
  { title, from, to, ip, ...entry }: {
    action: AuditAction;
    entityType: string;
    entityId: string;
    userId: string;
    ip: string;
    title?: string;
    from?: string;
    to?: string;
  },
) {
  await db.auditLog.create({
    data: { ...entry, ipAddress: ip, oldValue: from ? { status: from } : undefined, newValue: { title, status: to } },
  });
}

export const readPage = (value: unknown) => Math.min(1000, Math.max(1, Math.trunc(Number(value)) || 1));

/** Берём на одну запись больше, чтобы узнать, есть ли следующая страница. */
const slice = (page: number) => ({ skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE + 1 });
const paged = <Row, T>(rows: Row[], page: number, map: (row: Row) => T): Paged<T> => ({
  items: rows.slice(0, PAGE_SIZE).map(map),
  page,
  hasMore: rows.length > PAGE_SIZE,
});

const NEWEST = [{ createdAt: "desc" }, { id: "desc" }] satisfies Prisma.UserOrderByWithRelationInput[];

// "!" вместо хеша у тех, кто только оставил заявку: они не регистрировались.
const REGISTERED = { role: "CLIENT", passwordHash: { not: "!" } } satisfies Prisma.UserWhereInput;
const userSelect = { id: true, fullName: true, phone: true, email: true, isActive: true, createdAt: true } satisfies Prisma.UserSelect;
const toUser = ({ createdAt, ...user }: Prisma.UserGetPayload<{ select: typeof userSelect }>): AdminUser => ({
  ...user,
  at: stamp(createdAt),
});

const eventSelect = {
  id: true, action: true, oldValue: true, newValue: true, ipAddress: true, createdAt: true, user: { select: { fullName: true } },
} satisfies Prisma.AuditLogSelect;
function toEvent(row: Prisma.AuditLogGetPayload<{ select: typeof eventSelect }>): AdminEvent {
  const read = (json: Prisma.JsonValue, key: string) => {
    const value = json && typeof json === "object" && !Array.isArray(json) ? json[key] : null;
    return typeof value === "string" ? value : null;
  };
  return {
    id: row.id,
    action: row.action,
    title: read(row.newValue, "title"),
    from: read(row.oldValue, "status"),
    to: read(row.newValue, "status"),
    who: row.user.fullName,
    ip: row.ipAddress,
    at: stamp(row.createdAt),
  };
}

/** Счётчики в меню панели. */
export async function getBadges(): Promise<{ pending: number; newLeads: number }> {
  const db = getDb();
  const [pending, newLeads] = await Promise.all([
    db.privateListing.count({ where: { status: "pending" } }),
    db.lead.count({ where: { stage: "NEW" } }),
  ]);
  return { pending, newLeads };
}

export async function getDashboard(): Promise<AdminDashboard> {
  const db = getDb();
  const [badges, approved, users, usersThisWeek, waiting, recentUsers, events] = await Promise.all([
    getBadges(),
    db.privateListing.count({ where: { status: "approved" } }),
    db.user.count({ where: REGISTERED }),
    db.user.count({ where: { ...REGISTERED, createdAt: { gt: new Date(Date.now() - WEEK_MS) } } }),
    db.privateListing.findMany({
      where: { status: "pending" },
      orderBy: { createdAt: "asc" },
      take: 5,
      select: { id: true, brand: true, model: true, year: true, priceUsd: true, sellerName: true, createdAt: true },
    }),
    db.user.findMany({ where: REGISTERED, orderBy: NEWEST, take: 5, select: userSelect }),
    db.auditLog.findMany({ orderBy: NEWEST, take: 6, select: eventSelect }),
  ]);
  return {
    ...badges,
    approved,
    users,
    usersThisWeek,
    waiting: waiting.map((row) => ({
      id: row.id,
      title: `${row.brand} ${row.model} ${row.year}`,
      seller: row.sellerName,
      priceUsd: Number(row.priceUsd),
      at: stamp(row.createdAt),
    })),
    recentUsers: recentUsers.map(toUser),
    events: events.map(toEvent),
  };
}

export async function getUsers(page: number, query: string): Promise<Paged<AdminUser>> {
  // 0555 12-34-56 ищем как 555123456: в базе номера вида +996555123456.
  const digits = query.replace(/\D/g, "").replace(/^0/, "");
  const rows = await getDb().user.findMany({
    where: {
      ...REGISTERED,
      ...(query && {
        OR: [
          { fullName: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
          ...(digits ? [{ phone: { contains: digits } }] : []),
        ],
      }),
    },
    orderBy: NEWEST,
    ...slice(page),
    select: userSelect,
  });
  return paged(rows, page, toUser);
}

export async function getHistory(page: number): Promise<Paged<AdminEvent>> {
  return paged(await getDb().auditLog.findMany({ orderBy: NEWEST, ...slice(page), select: eventSelect }), page, toEvent);
}

/** Сначала новые заявки: стадии в базе идут по порядку воронки. */
export async function getLeads(page: number): Promise<Paged<AdminLead>> {
  const rows = await getDb().lead.findMany({
    orderBy: [{ stage: "asc" }, ...NEWEST],
    ...slice(page),
    select: {
      id: true, leadType: true, stage: true, notes: true, createdAt: true,
      client: { select: { fullName: true, phone: true } },
      vehicle: { select: { brand: true, model: true, year: true } },
      branch: { select: { nameRu: true } },
    },
  });
  return paged(rows, page, (row) => ({
    id: row.id,
    type: row.leadType,
    stage: row.stage,
    name: row.client.fullName,
    phone: row.client.phone ?? "",
    car: row.vehicle && `${row.vehicle.brand} ${row.vehicle.model} ${row.vehicle.year}`,
    branch: row.branch.nameRu,
    notes: row.notes,
    at: stamp(row.createdAt),
  }));
}

export const getAllBranches = (): Promise<AdminBranch[]> =>
  getDb().branch.findMany({
    orderBy: [{ isActive: "desc" }, { city: "asc" }, { nameRu: "asc" }],
    select: {
      id: true, nameRu: true, nameKy: true, city: true, addressRu: true, addressKy: true,
      coordinates: true, twoGisUrl: true, phone: true, isActive: true,
    },
  });

const carPhotos = { where: { type: { in: CAR_PHOTO_TYPES } }, orderBy: { sortOrder: "asc" }, select: { id: true, url: true } } satisfies Prisma.Vehicle$mediaArgs;

/** Проданные в конце: статусы в базе идут по порядку. */
export async function getStock(page: number): Promise<Paged<AdminCar>> {
  const rows = await getDb().vehicle.findMany({
    orderBy: [{ status: "asc" }, ...NEWEST],
    ...slice(page),
    select: {
      id: true, brand: true, model: true, year: true, status: true, priceUsd: true, isHotDeal: true, createdAt: true,
      branch: { select: { nameRu: true } },
      bookings: openBooking,
      media: { ...carPhotos, take: 1 },
    },
  });
  return paged(rows, page, (row) => ({
    id: row.id,
    href: `/admin/cars/edit?id=${row.id}`,
    seller: null,
    title: `${row.brand} ${row.model} ${row.year}`,
    status: currentStatus(row),
    priceUsd: Number(row.priceUsd),
    branch: row.branch.nameRu,
    isHotDeal: row.isHotDeal,
    image: row.media[0]?.url ?? null,
    at: stamp(row.createdAt),
  }));
}

/** Объявления частных продавцов, которые сейчас видны в каталоге сайта: те же условия, что в lib/cars.ts. */
export async function getSiteListings(): Promise<AdminCar[]> {
  const rows = await getDb().privateListing.findMany({
    where: PUBLIC_LISTING,
    orderBy: { publishedAt: "desc" },
    take: 200,
    select: {
      id: true, brand: true, model: true, year: true, priceUsd: true, city: true, sellerName: true, publishedAt: true,
      photos: { orderBy: { sortOrder: "asc" }, take: 1, select: { id: true } },
      payments: openDeposits,
    },
  });
  return rows.map((row) => ({
    id: row.id,
    href: "/admin/listings?status=approved",
    seller: row.sellerName,
    title: `${row.brand} ${row.model} ${row.year}`,
    status: listingStatus(row.payments),
    priceUsd: Number(row.priceUsd),
    branch: row.city,
    isHotDeal: false,
    image: row.photos[0] ? photoUrl(row.photos[0].id) : null,
    at: stamp(row.publishedAt ?? new Date()),
  }));
}

export async function getStockCar(id: string): Promise<AdminCarForm | null> {
  if (!isUuid(id)) return null;
  const row = await getDb().vehicle.findUnique({
    where: { id },
    select: {
      id: true, branchId: true, brand: true, model: true, year: true, bodyType: true, engineType: true, engineVolume: true,
      transmission: true, driveType: true, mileageKm: true, colorRu: true, trimName: true, vin: true, priceUsd: true,
      discountUsd: true, depositAmountUsd: true, status: true, isHotDeal: true, specsJson: true, whatsapp: true, media: carPhotos,
    },
  });
  if (!row) return null;
  const { media, specsJson, ...car } = row;
  const options = specsJson && typeof specsJson === "object" && !Array.isArray(specsJson) ? specsJson.ru : null;
  return {
    ...car,
    engineVolume: Number(car.engineVolume),
    priceUsd: Number(car.priceUsd),
    discountUsd: Number(car.discountUsd),
    depositAmountUsd: Number(car.depositAmountUsd),
    whatsapp: car.whatsapp ?? "",
    options: Array.isArray(options) ? options.filter((item) => typeof item === "string").join("\n") : "",
    photos: media,
  };
}
