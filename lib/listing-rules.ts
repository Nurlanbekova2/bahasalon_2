import type { Dict } from "@/app/i18n";
import type { Body, Drive, Engine, Gearbox, VehicleStatus } from "./types";

// Общие правила формы /sell для браузера и сервера.
export const MAX_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 650_000;
export const MIN_YEAR = 1950;

export const CITIES = ["Бишкек", "Ош", "Джалал-Абад"] as const;
export const ENGINES: readonly Engine[] = ["PETROL", "HYBRID", "ELECTRIC", "DIESEL"];
export const GEARBOXES: readonly Gearbox[] = ["AUTOMATIC", "ROBOT", "CVT", "MANUAL"];
export const DRIVES: readonly Drive[] = ["FWD", "RWD", "AWD"];
export const BODIES: readonly Body[] = ["SEDAN", "SUV", "CROSSOVER", "MINIVAN", "PICKUP", "COUPE"];
export const VEHICLE_STATUSES: readonly VehicleStatus[] = ["IN_STOCK", "IN_TRANSIT", "RESERVED", "LOCKED_FOR_PAYMENT", "SOLD"];

export type CarError = keyof Dict["admin"]["cars"]["errors"];
export type SellError = keyof Dict["sell"]["errors"];
