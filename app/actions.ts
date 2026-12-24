"use server";

import { headers } from "next/headers";
import { brandName, tidyName } from "@/lib/brands";
import { getClientId } from "@/lib/auth";
import { isUuid } from "@/lib/cars";
import { getDb } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { readImages } from "@/lib/images";
import { DRIVES, ENGINES, GEARBOXES, MAX_PHOTOS, MIN_YEAR, type SellError } from "@/lib/listing-rules";
import { isLimited } from "@/lib/rate-limit";
import { citiesOf, getBranches } from "@/lib/site";
import { LEAD_TYPES, type LeadResult } from "@/lib/types";

const HOUR_MS = 60 * 60 * 1000;
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

function text(form: FormData, key: string, max: number): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Целое число; пробелы между разрядами допустимы. */
function integer(form: FormData, key: string): number {
  const raw = text(form, key, 20).replace(/\s/g, "");
  return /^\d+$/.test(raw) ? Number(raw) : NaN;
}

const oneOf = <T extends string>(allowed: readonly T[], value: string): T | null => allowed.find((item) => item === value) ?? null;

export async function submitLead(form: FormData): Promise<LeadResult> {
  // Поле-ловушка: человек его не видит, бот заполняет.
  if (text(form, "website", 100)) return { ok: true };

  const leadType = oneOf(LEAD_TYPES, text(form, "type", 30)) ?? "BUY_REQUEST";
  const [brand, model, year, mileage] = ["brand", "model", "year", "mileage"].map((key) => text(form, key, 80));
  if (leadType === "TRADE_IN" && !(brand && model && year && mileage)) return { ok: false, error: "car" };
  const vin = text(form, "vin", 17);
  const name = text(form, "name", 150);
  if (name.length < 2) return { ok: false, error: "name" };
  const phone = normalizePhone(text(form, "phone", 30));
  if (!phone) return { ok: false, error: "phone" };

  const branchId = text(form, "branchId", 36);
  const carId = text(form, "carId", 36);
  // Заметку читает менеджер, поэтому она всегда на русском.
  const notes = [
    `Имя в заявке: ${name}`,
    leadType === "TRADE_IN" && `Авто клиента: ${brand} ${model}, ${year} г., пробег ${mileage} км${vin && `, VIN ${vin}`}`,
    text(form, "context", 300),
    text(form, "comment", 1000),
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const db = getDb();
    const vehicle = isUuid(carId) ? await db.vehicle.findUnique({ where: { id: carId }, select: { id: true } }) : null;
    const branch = isUuid(branchId)
      ? await db.branch.findFirst({ where: { id: branchId, isActive: true }, select: { id: true } })
      : null;
    if (!branch) {
      console.error("Заявка не сохранена: филиал не найден в таблице branches");
      return { ok: false, error: "unavailable" };
    }

    // Существующий профиль не меняем: форма открыта всем, номер не подтверждён.
    // "!" не является хешем, поэтому войти по такому паролю нельзя.
    const client = await db.user.upsert({
      where: { phone },
      update: {},
      create: { role: "CLIENT", fullName: name, phone, passwordHash: "!" },
      select: { id: true },
    });

    const duplicate = await db.lead.findFirst({
      where: {
        clientId: client.id,
        leadType,
        vehicleId: vehicle?.id ?? null,
        notes,
        stage: "NEW",
        createdAt: { gt: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
      },
      select: { id: true },
    });
    if (!duplicate) {
      await db.lead.create({
        data: { branchId: branch.id, clientId: client.id, vehicleId: vehicle?.id, leadType, notes },
      });
    }
    return { ok: true };
  } catch (error) {
    console.error("Заявка не сохранена:", error);
    return { ok: false, error: "unavailable" };
  }
}

/** Подать объявление может только вошедший пользователь. Новое объявление получает статус pending, в каталог оно попадёт после одобрения и оплаты размещения. */
export async function submitListing(form: FormData): Promise<{ ok: true } | { ok: false; error: SellError }> {
  if (text(form, "website", 100)) return { ok: true };
  const fail = (error: SellError) => ({ ok: false as const, error });
  let sellerId: string | null;
  try {
    sellerId = await getClientId();
  } catch (error) {
    console.error("Вход не проверен:", error);
    return fail("unavailable");
  }
  if (!sellerId) return fail("auth");

  // Одно написание марки: «toyota» и «Toyota» не должны стать двумя марками в каталоге.
  const brand = brandName(text(form, "brand", 50));
  if (!brand) return fail("brand");
  const model = tidyName(text(form, "model", 80));
  if (!model) return fail("model");
  const year = integer(form, "year");
  if (!(year >= MIN_YEAR && year <= new Date().getFullYear() + 1)) return fail("year");
  const mileageKm = integer(form, "mileage");
  if (!(mileageKm <= 2_000_000)) return fail("mileage");
  const engineType = oneOf(ENGINES, text(form, "engine", 20));
  if (!engineType) return fail("engine");
  const priceUsd = integer(form, "price");
  if (!(priceUsd >= 100 && priceUsd <= 5_000_000)) return fail("price");
  // Пока филиалов нет, город вписывают сами; после первого филиала выбирают из городов салона.
  const cities = citiesOf(await getBranches());
  const typed = text(form, "city", 50).replace(/\s+/g, " ");
  const city = cities.length > 0 ? oneOf(cities, typed) : typed;
  if (!city) return fail("city");

  const files = form.getAll("photos").filter((file): file is File => file instanceof File && file.size > 0);
  if (files.length === 0) return fail("photos");
  if (files.length > MAX_PHOTOS) return fail("photoFormat");
  const images = await readImages(files);
  if (!images) return fail("photoFormat");
  const photos = images.map((image, sortOrder) => ({ ...image, sortOrder }));

  const sellerName = text(form, "name", 150);
  if (sellerName.length < 2) return fail("name");
  const phone = normalizePhone(text(form, "phone", 30));
  if (!phone) return fail("phone");
  const whatsapp = normalizePhone(text(form, "whatsapp", 30));
  if (!whatsapp) return fail("whatsapp");

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (isLimited(`listing:${ip}`, 5, HOUR_MS)) return fail("limit");
  try {
    await getDb().privateListing.create({
      data: {
        sellerId,
        brand, model, year, mileageKm, engineType, priceUsd, city, sellerName, phone, whatsapp,
        transmission: oneOf(GEARBOXES, text(form, "gearbox", 20)),
        driveType: oneOf(DRIVES, text(form, "drive", 20)),
        description: text(form, "description", 2000) || null,
        photos: { create: photos },
      },
      select: { id: true },
    });
    return { ok: true };
  } catch (error) {
    console.error("Объявление не сохранено. Применены ли миграции 2_private_listings и 5_whatsapp?", error);
    return fail("unavailable");
  }
}
