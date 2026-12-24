import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "./db";
import type { BranchDto, RateDto } from "./types";

/** Сбрасывается, когда администратор меняет филиалы. */
export const BRANCHES_TAG = "branches";

/** Координаты «широта, долгота» из админ-панели. */
function locate(coordinates: string | null): BranchDto["location"] {
  const [lat, lng] = (coordinates ?? "").split(",").map((part) => Number(part.trim() || NaN));
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** Действующие филиалы из базы: что администратор добавил, то и видно на сайте. */
export async function getBranches(): Promise<BranchDto[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(BRANCHES_TAG);
  try {
    const rows = await getDb().branch.findMany({ where: { isActive: true }, orderBy: [{ city: "asc" }, { nameRu: "asc" }] });
    return rows.map((b) => ({
      id: b.id,
      city: b.city,
      // Английских полей в схеме нет, для EN берём русские.
      name: { ru: b.nameRu, kg: b.nameKy, en: b.nameRu },
      address: { ru: b.addressRu, kg: b.addressKy, en: b.addressRu },
      phone: b.phone,
      location: locate(b.coordinates),
      twoGisUrl: b.twoGisUrl,
    }));
  } catch (error) {
    console.error("Филиалы недоступны:", error);
    return [];
  }
}

/** Города, где есть филиалы, без повторов. */
export const citiesOf = (branches: BranchDto[]) => [...new Set(branches.map((branch) => branch.city))];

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
