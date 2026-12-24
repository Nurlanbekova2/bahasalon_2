"use server";

import { randomUUID } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { brandName, tidyName } from "@/lib/brands";
import { clientIp, writeAudit } from "@/lib/admin";
import {
  AuthNotConfigured, checkAdminPassword, endSession, ensureAdmin, getAdmin, getCodeStep, getLinkStep, linkTelegram,
  startCodeStep, startLinkStep, startSession,
} from "@/lib/auth";
import { CAR_PHOTO_TYPES, carPhotoUrl, CARS_TAG, isUuid } from "@/lib/cars";
import { getDb } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { readImages } from "@/lib/images";
import {
  BODIES, type CarError, DRIVES, ENGINES, GEARBOXES, MAX_PHOTOS, MIN_YEAR, VEHICLE_STATUSES,
} from "@/lib/listing-rules";
import { isLimited } from "@/lib/rate-limit";
import { BRANCHES_TAG } from "@/lib/site";
import { cleanTwoGisUrl, expandTwoGisUrl, twoGisPoint } from "@/lib/two-gis";
import { findTelegramChat, sendTelegram, telegramBotName } from "@/lib/telegram";
import { type AuditAction, type BranchError, LEAD_STAGES, type LeadStage } from "@/lib/types";

export type LoginError = "credentials" | "limit" | "setup" | "unavailable" | "telegram" | "code" | "expired";
/** link: бот ещё не знает, куда слать код. bot: его имя. */
export type LoginState = { step: "password" | "link" | "code"; error: LoginError | null; bot?: string };

const LIMIT_WINDOW_MS = 15 * 60 * 1000;
const passwordStep = (error: LoginError | null): LoginState => ({ step: "password", error });

/** Вход в два шага: email с паролем, затем код из Telegram. Без кода сессия не создаётся. */
export async function login(previous: LoginState, form: FormData): Promise<LoginState> {
  if (form.has("back")) return passwordStep(null);
  try {
    if (form.has("linked")) return await checkLink(previous);
    return form.has("code") ? await checkCode(form) : await checkPassword(form);
  } catch (error) {
    console.error("Вход не выполнен:", error);
    return passwordStep(error instanceof AuthNotConfigured ? "setup" : "unavailable");
  }
}

type Admin = Parameters<typeof startCodeStep>[0];

/** Куда слать код: чат из .env, а если он не задан, то привязанный при первом входе. */
const savedChat = (admin: Admin) => process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() || admin.telegramChatId?.toString();
/** Поиск по сообщениям боту нужен, только пока чат неизвестен. */
const adminChat = async (admin: Admin) => savedChat(admin) ?? findTelegramChat();

async function checkPassword(form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 120);
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (!email || !password) return passwordStep("credentials");
  if (isLimited(`login:${email}`, 5, LIMIT_WINDOW_MS)) return passwordStep("limit");
  if (!checkAdminPassword(email, password)) return passwordStep("credentials");

  const admin = await ensureAdmin();
  try {
    const chatId = await adminChat(admin);
    if (chatId) return await sendCode(admin, chatId);
    await startLinkStep(admin);
    return { step: "link", error: null, bot: await telegramBotName() };
  } catch (error) {
    console.error("Бот не отвечает:", error);
    return passwordStep("telegram");
  }
}

/** Первый вход: форма сама спрашивает, написали ли боту. Как только написали, шлём туда код. */
async function checkLink(previous: LoginState): Promise<LoginState> {
  // Пока запрос шёл, могли нажать «Назад».
  if (previous.step !== "link") return previous;
  const admin = await getLinkStep();
  if (!admin) return passwordStep("expired");
  try {
    const chatId = await adminChat(admin);
    return chatId ? await sendCode(admin, chatId) : { ...previous, error: null };
  } catch (error) {
    console.error("Бот не отвечает:", error);
    return { ...previous, error: "telegram" };
  }
}

async function sendCode(admin: Admin, chatId: string): Promise<LoginState> {
  const code = await startCodeStep(admin, chatId);
  await sendTelegram(
    chatId,
    `Код для входа в админку «Баха 777»: ${code}\nДействует 5 минут. Никому его не сообщайте. Если входите не вы, смените пароль.`,
  );
  return { step: "code", error: null };
}

async function checkCode(form: FormData): Promise<LoginState> {
  const step = await getCodeStep();
  if (!step) return passwordStep("expired");
  if (isLimited(`code:${step.user.id}`, 5, LIMIT_WINDOW_MS)) return passwordStep("limit");
  if (!step.matches(String(form.get("code")).replace(/\D/g, ""))) return { step: "code", error: "code" };
  const saved = savedChat(step.user);
  if (!saved) await linkTelegram(step.user, step.chatId);
  else if (saved !== step.chatId) return passwordStep("expired");
  await writeAudit(getDb(), { action: "LOGIN", entityType: "users", entityId: step.user.id, userId: step.user.id, ip: await clientIp() });
  await startSession(step.user);
  refresh();
  return { step: "code", error: null };
}

export async function logout() {
  await endSession();
  refresh();
}

type Change = {
  action: AuditAction;
  entityType: string;
  entityId: string;
  title: string;
  from?: string;
  to?: string;
};

/**
 * Решение администратора и запись о нём в истории: сохраняются вместе или не сохраняются вовсе.
 * run возвращает null, если менять нечего.
 */
async function change(run: (tx: Prisma.TransactionClient, adminId: string) => Promise<Change | null>): Promise<boolean> {
  try {
    const admin = await getAdmin();
    if (!admin) return false;
    const ip = await clientIp();
    const done = await getDb().$transaction(async (tx) => {
      const made = await run(tx, admin.id);
      if (made) await writeAudit(tx, { ...made, userId: admin.id, ip });
      return Boolean(made);
      // Фото до 4 МБ могут идти в базу дольше пяти секунд, которые Prisma даёт по умолчанию.
    }, { timeout: 30_000, maxWait: 10_000 });
    if (done) refresh();
    return done;
  } catch (error) {
    console.error("Изменение не сохранено:", error);
    return false;
  }
}

export async function moderate(id: string, status: "approved" | "rejected"): Promise<boolean> {
  if (!isUuid(id) || (status !== "approved" && status !== "rejected")) return false;
  const done = await change(async (tx, adminId) => {
    const current = await tx.privateListing.findUnique({ where: { id }, select: { status: true, brand: true, model: true, year: true } });
    if (!current || current.status === status) return null;
    // Условие по прежнему статусу: два администратора не перезапишут решения друг друга.
    const { count } = await tx.privateListing.updateMany({
      where: { id, status: current.status },
      data: { status, moderatedById: adminId, moderatedAt: new Date() },
    });
    if (count === 0) return null;
    return {
      action: "MODERATE_LISTING", entityType: "private_listings", entityId: id,
      title: `${current.brand} ${current.model} ${current.year}`, from: current.status, to: status,
    };
  });
  if (done) updateTag(CARS_TAG);
  return done;
}

/**
 * Публикует одобренное объявление без уведомления Finik. Нужно, когда продавец заплатил, а уведомление
 * не дошло (например, оплату запускали с localhost). Администратор сначала сверяет оплату в кабинете Finik.
 */
export async function publishListing(id: string): Promise<boolean> {
  if (!isUuid(id)) return false;
  const done = await change(async (tx) => {
    const { count } = await tx.privateListing.updateMany({
      where: { id, status: "approved", publishedAt: null },
      data: { publishedAt: new Date() },
    });
    if (count === 0) return null;
    const listing = await tx.privateListing.findUniqueOrThrow({ where: { id }, select: { brand: true, model: true, year: true } });
    // Страница оплаты у продавца перестаёт ждать. Если уведомление Finik всё же придёт, платёж запишется как оплата.
    await tx.listingPayment.updateMany({
      where: { listingId: id, kind: "PLACEMENT", status: "PENDING", paidAt: null },
      data: { expiresAt: new Date() },
    });
    return {
      action: "PUBLISH_LISTING", entityType: "private_listings", entityId: id,
      title: `${listing.brand} ${listing.model} ${listing.year}`,
    };
  });
  if (done) updateTag(CARS_TAG);
  return done;
}

/** Заблокированный сразу выходит из аккаунта: активность проверяется при каждом запросе. */
export async function setUserActive(id: string, isActive: boolean): Promise<boolean> {
  if (!isUuid(id) || typeof isActive !== "boolean") return false;
  return change(async (tx) => {
    const { count } = await tx.user.updateMany({ where: { id, role: "CLIENT", isActive: !isActive }, data: { isActive } });
    if (count === 0) return null;
    const user = await tx.user.findUniqueOrThrow({ where: { id }, select: { fullName: true, phone: true, email: true } });
    return {
      action: isActive ? "UNBLOCK_USER" : "BLOCK_USER", entityType: "users", entityId: id,
      title: `${user.fullName}, ${user.phone ?? user.email}`,
    };
  });
}

export async function setLeadStage(id: string, stage: LeadStage): Promise<boolean> {
  if (!isUuid(id) || !LEAD_STAGES.includes(stage)) return false;
  return change(async (tx) => {
    const lead = await tx.lead.findUnique({
      where: { id },
      select: { stage: true, takenAt: true, client: { select: { fullName: true, phone: true, email: true } } },
    });
    if (!lead || lead.stage === stage) return null;
    const { count } = await tx.lead.updateMany({
      where: { id, stage: lead.stage },
      data: { stage, takenAt: lead.takenAt ?? new Date() },
    });
    if (count === 0) return null;
    return {
      action: "SET_LEAD_STAGE", entityType: "leads", entityId: id,
      title: `${lead.client.fullName}, ${lead.client.phone ?? lead.client.email}`, from: lead.stage, to: stage,
    };
  });
}

/** Новый филиал (id пустой) или правка существующего. null: сохранено. */
export async function saveBranch(id: string | null, form: FormData): Promise<BranchError | null> {
  if (id !== null && !isUuid(id)) return "failed";
  const text = (key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);
  // Город любой: новый сразу появится на сайте. Лишние пробелы убираем, чтобы «Ош» и «Ош » не стали двумя городами.
  const city = text("city", 50).replace(/\s+/g, " ");
  const nameRu = text("nameRu", 150);
  const addressRu = text("addressRu", 300);
  if (!city || !nameRu || !addressRu) return "required";
  const phone = normalizePhone(text("phone", 30));
  if (!phone) return "phone";
  const link = text("twoGisUrl", 300);
  const twoGisUrl = link ? cleanTwoGisUrl(link) : null;
  if (link && !twoGisUrl) return "twoGisUrl";
  let coordinates = text("coordinates", 50) || null;
  if (coordinates) {
    const [lat, lng, extra] = coordinates.split(",").map((part) => Number(part.trim() || NaN));
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || extra !== undefined) return "coordinates";
  } else if (twoGisUrl) {
    // Точку не отметили: берём её из ссылки 2ГИС (короткую ссылку сначала раскрываем).
    const point = twoGisPoint(await expandTwoGisUrl(twoGisUrl));
    if (point) coordinates = `${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`;
  }
  // Кыргызские поля можно не заполнять, тогда берём русские.
  const data = {
    city, nameRu, addressRu, phone, coordinates, twoGisUrl,
    nameKy: text("nameKy", 150) || nameRu,
    addressKy: text("addressKy", 300) || addressRu,
    isActive: form.has("isActive"),
  };
  const done = await change(async (tx) => {
    const branch = id
      ? await tx.branch.update({ where: { id }, data, select: { id: true } })
      : await tx.branch.create({ data: { ...data, workingHours: {} }, select: { id: true } });
    return { action: id ? "UPDATE_BRANCH" : "CREATE_BRANCH", entityType: "branches", entityId: branch.id, title: `${nameRu}, ${city}` };
  });
  if (!done) return "failed";
  updateTag(BRANCHES_TAG);
  return null;
}

/**
 * Новый автомобиль салона (id пустой) или правка существующего. null: сохранено.
 * order: фото по порядку, id уже сохранённого или "new" для очередного файла из photos.
 */
export async function saveCar(id: string | null, form: FormData): Promise<CarError | null> {
  // Вход проверяем до чтения файлов, а не только перед записью.
  if ((id !== null && !isUuid(id)) || !(await getAdmin().catch(() => null))) return "failed";
  const text = (key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);
  const oneOf = <T extends string>(allowed: readonly T[], key: string) => allowed.find((item) => item === form.get(key));
  /** Пустое необязательное поле считаем нулём, пробелы между разрядами допустимы. */
  const number = (key: string) => Number(text(key, 20).replace(/\s/g, "").replace(",", "."));

  const branchId = text("branchId", 36);
  if (!isUuid(branchId)) return "branch";
  const brand = brandName(text("brand", 50));
  if (!brand) return "brand";
  const model = tidyName(text("model", 80));
  if (!model) return "model";
  const year = number("year");
  if (!(Number.isInteger(year) && year >= MIN_YEAR && year <= new Date().getFullYear() + 1)) return "year";
  const [bodyType, engineType] = [oneOf(BODIES, "bodyType"), oneOf(ENGINES, "engineType")];
  const [transmission, driveType, status] = [oneOf(GEARBOXES, "transmission"), oneOf(DRIVES, "driveType"), oneOf(VEHICLE_STATUSES, "status")];
  if (!bodyType || !engineType || !transmission || !driveType || !status) return "failed";
  const engineVolume = number("engineVolume");
  if (!(engineVolume > 0 && engineVolume < 1000)) return "engineVolume";
  const mileageKm = number("mileageKm");
  if (!text("mileageKm", 20) || !(Number.isInteger(mileageKm) && mileageKm >= 0 && mileageKm <= 2_000_000)) return "mileageKm";
  const colorRu = text("colorRu", 50);
  if (!colorRu) return "colorRu";
  const vin = text("vin", 30).toUpperCase().replace(/\s/g, "");
  if (!/^[A-Z0-9-]{5,17}$/.test(vin)) return "vin";
  const priceUsd = number("priceUsd");
  if (!(priceUsd >= 100 && priceUsd <= 5_000_000)) return "priceUsd";
  const discountUsd = number("discountUsd");
  if (!(discountUsd >= 0 && discountUsd < priceUsd)) return "discountUsd";
  const depositAmountUsd = number("depositAmountUsd");
  if (!(depositAmountUsd >= 0 && depositAmountUsd <= priceUsd)) return "depositAmountUsd";

  const whatsapp = normalizePhone(text("whatsapp", 30));
  if (text("whatsapp", 30) && !whatsapp) return "whatsapp";

  const order = form.getAll("order").map(String);
  const files = form.getAll("photos").filter((file): file is File => file instanceof File && file.size > 0);
  if (order.length === 0) return "photos";
  if (order.length > MAX_PHOTOS || order.filter((item) => item === "new").length !== files.length) return "photoFormat";
  const kept = order.filter((item) => item !== "new");
  if (!kept.every(isUuid) || (!id && kept.length > 0)) return "photoFormat";
  const images = await readImages(files).catch(() => null);
  if (!images) return "photoFormat";

  const options = text("options", 3000).split("\n").map((line) => line.trim()).filter(Boolean);
  const data = {
    branchId, brand, model, year, bodyType, engineType, engineVolume, transmission, driveType, mileageKm, status,
    colorRu, colorKy: colorRu, trimName: text("trimName", 100), vin, priceUsd, discountUsd, depositAmountUsd, whatsapp,
    isHotDeal: form.has("isHotDeal"), specsJson: { ru: options },
  };
  let problem: CarError = "failed";
  const done = await change(async (tx) => {
    if (await tx.vehicle.findFirst({ where: { vin, ...(id && { id: { not: id } }) }, select: { id: true } })) {
      problem = "vinTaken";
      return null;
    }
    const vehicleId = id ?? randomUUID();
    const before = id ? await tx.vehicle.findUnique({ where: { id }, select: { status: true } }) : null;
    if (id) {
      await tx.vehicle.update({ where: { id }, data });
      await tx.vehicleMedia.deleteMany({ where: { vehicleId, type: { in: CAR_PHOTO_TYPES }, id: { notIn: kept } } });
    } else {
      const slug = [brand, model, year].join("-").toLowerCase().replace(/[^\p{L}\d]+/gu, "-");
      await tx.vehicle.create({ data: { ...data, id: vehicleId, seoSlug: `${slug}-${vehicleId.slice(0, 8)}` } });
    }
    const queue = [...images];
    for (const [index, item] of order.entries()) {
      const sortOrder = index + 1;
      if (item !== "new") {
        await tx.vehicleMedia.updateMany({ where: { id: item, vehicleId }, data: { sortOrder } });
        continue;
      }
      const mediaId = randomUUID();
      await tx.vehicleMedia.create({
        data: { id: mediaId, vehicleId, type: "PHOTO_EXTERIOR", url: carPhotoUrl(mediaId), sortOrder, file: { create: queue.shift()! } },
      });
    }
    const changed = before && before.status !== status;
    return {
      action: id ? "UPDATE_CAR" : "CREATE_CAR", entityType: "vehicles", entityId: vehicleId, title: `${brand} ${model} ${year}`,
      ...(changed && { from: before.status, to: status }),
    };
  });
  if (!done) return problem;
  updateTag(CARS_TAG);
  return null;
}

/** Машину с заявками, бронью или продажей база удалить не даст: вернётся false. */
export async function deleteCar(id: string): Promise<boolean> {
  if (!isUuid(id)) return false;
  const done = await change(async (tx) => {
    const car = await tx.vehicle.delete({ where: { id }, select: { brand: true, model: true, year: true } });
    return { action: "DELETE_CAR", entityType: "vehicles", entityId: id, title: `${car.brand} ${car.model} ${car.year}` };
  });
  if (done) updateTag(CARS_TAG);
  return done;
}
