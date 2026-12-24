import type { Dict } from "@/app/i18n";
import { brandName } from "./brands";
import type { CarCard, Engine } from "./types";

export const STATUS_FILTERS = ["IN_STOCK", "IN_TRANSIT", "RESERVED"] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];
const ENGINE_VALUES: readonly Engine[] = ["PETROL", "HYBRID", "ELECTRIC", "DIESEL"];
/** Цена брони на сайте в сомах. Не зависит от задатка, записанного у автомобиля. */
export const BOOKING_PRICE_KGS = 1;
/** Цена размещения объявления частного продавца в сомах: платится после одобрения. */
export const LISTING_PRICE_KGS = 1;
const SORTS = ["", "price", "-price"] as const;

export type Condition = "" | "new" | "used";
export type Sort = (typeof SORTS)[number];
/** Пустой список и ноль означают «любой». Цены в долларах. */
export type Filters = {
  city: string;
  brand: string[];
  model: string;
  engine: Engine[];
  status: StatusFilter[];
  condition: Condition;
  hot: boolean;
  yearFrom: number;
  yearTo: number;
  priceFrom: number;
  priceTo: number;
};
export const NO_FILTERS: Filters = {
  city: "", brand: [], model: "", engine: [], status: [], condition: "", hot: false,
  yearFrom: 0, yearTo: 0, priceFrom: 0, priceTo: 0,
};

/** Город хранится в базе по-русски. Новый город без перевода показываем как есть. */
export const cityName = (city: string, t: Dict) => (t.cities as Record<string, string>)[city] ?? city;

export const finalPrice = (car: CarCard) => car.priceUsd - car.discountUsd;
export const carName = (car: CarCard) => `${car.brand} ${car.model} ${car.year}`;
export const isHot = (car: CarCard) => car.isHotDeal || car.discountUsd > 0;
/** Автомобиль занят: забронирован или его сейчас оплачивают. */
export const isTaken = (car: CarCard) => car.status === "RESERVED" || car.status === "LOCKED_FOR_PAYMENT";
export const statusFilterOf = (car: CarCard): StatusFilter =>
  car.status === "LOCKED_FOR_PAYMENT" ? "RESERVED" : car.status;

export const isFiltered = (f: Filters) => Object.values(f).some((value) => (Array.isArray(value) ? value.length > 0 : value));

const number = (value: string | null) => (/^\d{1,9}$/.test(value ?? "") ? Number(value) : 0);
const list = (value: string | null) => (value ? value.split(",").filter(Boolean) : []);

/** Фильтры живут в адресной строке, поэтому подборку можно отправить ссылкой. */
export function parseFilters(params: URLSearchParams): Filters {
  const engines = list(params.get("engine"));
  const statuses = list(params.get("status"));
  const condition = params.get("condition");
  return {
    city: params.get("city") ?? "",
    brand: list(params.get("brand")),
    model: params.get("model") ?? "",
    engine: ENGINE_VALUES.filter((value) => engines.includes(value)),
    status: STATUS_FILTERS.filter((value) => statuses.includes(value)),
    condition: condition === "new" || condition === "used" ? condition : "",
    hot: params.get("hot") === "1",
    yearFrom: number(params.get("yearFrom")),
    yearTo: number(params.get("yearTo")),
    priceFrom: number(params.get("priceFrom")),
    priceTo: number(params.get("priceTo")),
  };
}

export const parseSort = (params: URLSearchParams): Sort => SORTS.find((sort) => sort === params.get("sort")) ?? "";

export function catalogHref(filters: Partial<Filters>, { saved = false, sort = "" }: { saved?: boolean; sort?: Sort } = {}): string {
  const params = new URLSearchParams();
  if (saved) params.set("saved", "1");
  for (const [key, value] of Object.entries(filters)) {
    const text = Array.isArray(value) ? value.join(",") : value === true ? "1" : value ? String(value) : "";
    if (text) params.set(key, text);
  }
  if (sort) params.set("sort", sort);
  const query = params.toString();
  return query ? `/catalog?${query}` : "/catalog";
}

const inRange = (value: number, from: number, to: number) => value >= from && (!to || value <= to);
const isIn = <T>(values: T[], value: T) => values.length === 0 || values.includes(value);

export function matches(car: CarCard, f: Filters): boolean {
  return (
    (!f.city || car.city === f.city) &&
    // Марку из старой ссылки («toyota») сравниваем в одном написании.
    isIn(f.brand.map(brandName), car.brand) &&
    (!f.model || car.model === f.model) &&
    isIn(f.engine, car.engine) &&
    isIn(f.status, statusFilterOf(car)) &&
    (!f.condition || (f.condition === "new") === (car.mileageKm === 0)) &&
    (!f.hot || isHot(car)) &&
    inRange(car.year, f.yearFrom, f.yearTo) &&
    inRange(finalPrice(car), f.priceFrom, f.priceTo)
  );
}

export function sortCars(cars: CarCard[], sort: Sort): CarCard[] {
  if (!sort) return cars;
  const direction = sort === "price" ? 1 : -1;
  return [...cars].sort((a, b) => (finalPrice(a) - finalPrice(b)) * direction);
}

/** Марки с числом автомобилей и фото первого из них. */
export function brandsOf(cars: CarCard[]): { brand: string; count: number; image: string | null }[] {
  const brands = new Map<string, { brand: string; count: number; image: string | null }>();
  for (const car of cars) {
    const entry = brands.get(car.brand) ?? { brand: car.brand, count: 0, image: null };
    entry.count += 1;
    entry.image ??= car.image;
    brands.set(car.brand, entry);
  }
  return [...brands.values()].sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand));
}
