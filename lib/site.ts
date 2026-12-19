import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "./db";
import type { BranchDto, RateDto } from "./types";

/** Сбрасывается, когда администратор меняет филиалы. */
export const BRANCHES_TAG = "branches";

/** Центры городов: карта до появления точных координат филиала. */
const CITY_CENTER: Record<string, { lat: number; lng: number }> = {
  Бишкек: { lat: 42.8746, lng: 74.5698 },
  Ош: { lat: 40.5139, lng: 72.8161 },
  "Джалал-Абад": { lat: 40.9332, lng: 73.0 },
};

function locate(city: string, coordinates: string | null): BranchDto["location"] {
  const [lat, lng] = (coordinates ?? "").split(",").map((part) => Number(part.trim() || NaN));
  if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng, exact: true };
  return CITY_CENTER[city] ? { ...CITY_CENTER[city], exact: false } : null;
}

/** Города из ТЗ: показываются, пока таблица branches пуста. */
const DEFAULT_BRANCHES: BranchDto[] = Object.keys(CITY_CENTER).map((city) => ({
  id: null, city, name: null, address: null, phone: null, location: locate(city, null),
}));

export async function getBranches(): Promise<BranchDto[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(BRANCHES_TAG);
  try {
    const rows = await getDb().branch.findMany({ where: { isActive: true }, orderBy: { city: "asc" } });
    if (rows.length === 0) return DEFAULT_BRANCHES;
    return rows.map((b) => ({
      id: b.id,
      city: b.city,
      // Английских полей в схеме нет, для EN берём русские.
      name: { ru: b.nameRu, kg: b.nameKy, en: b.nameRu },
      address: { ru: b.addressRu, kg: b.addressKy, en: b.addressRu },
      phone: b.phone,
      location: locate(b.city, b.coordinates),
    }));
  } catch (error) {
    console.error("Филиалы недоступны:", error);
    return DEFAULT_BRANCHES;
  }
}

/** Внутренний курс салона, а если его не задали, официальный курс НБКР. */
export async function getRate(): Promise<RateDto> {
  "use cache";
  cacheLife("minutes");
  try {
    const last = await getDb().exchangeRate.findFirst({ orderBy: { createdAt: "desc" } });
    if (last) return { value: Number(last.salonRate), source: "salon" };
  } catch (error) {
    console.error("Курс салона недоступен:", error);
  }
  try {
    const res = await fetch("https://www.nbkr.kg/XML/daily.xml", { signal: AbortSignal.timeout(8000) });
    const match = (await res.text()).match(/ISOCode="USD">[\s\S]*?<Value>([\d,.]+)<\/Value>/);
    const value = Number(match?.[1].replace(",", "."));
    return value > 0 ? { value, source: "nbkr" } : null;
  } catch (error) {
    console.error("Курс НБКР недоступен:", error);
    return null;
  }
}
