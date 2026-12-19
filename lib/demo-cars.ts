import type { CarCard } from "./types";

/**
 * Примеры для разработки: видны, пока таблица vehicles пуста. В продакшене не показываются,
 * если не задана переменная DEMO_CATALOG=1. Цены, пробег и сроки условные.
 */
const sample = (
  id: string,
  car: Pick<CarCard, "city" | "brand" | "model" | "year" | "engine" | "engineVolume" | "gearbox" | "drive" | "trim" | "priceUsd"> &
    Partial<CarCard>,
): CarCard => ({
  source: "dealer",
  mileageKm: 0,
  discountUsd: 0,
  depositUsd: 500,
  status: "IN_STOCK",
  isHotDeal: false,
  stage: null,
  eta: null,
  image: `/cars/${id}.webp`,
  ...car,
  id,
});

export const DEMO_CARS: CarCard[] = [
  sample("land-cruiser-300", {
    city: "Бишкек", brand: "Toyota", model: "Land Cruiser 300", year: 2023, engine: "PETROL", engineVolume: 3.5,
    gearbox: "AUTOMATIC", drive: "AWD", trim: "VX-R", mileageKm: 18400, priceUsd: 98500, discountUsd: 3500, depositUsd: 1500, isHotDeal: true,
  }),
  sample("zeekr-001", {
    city: "Бишкек", brand: "Zeekr", model: "001", year: 2023, engine: "ELECTRIC", engineVolume: 100,
    gearbox: "AUTOMATIC", drive: "AWD", trim: "YOU", mileageKm: 21700, priceUsd: 38900, depositUsd: 700,
  }),
  sample("lexus-rx", {
    city: "Ош", brand: "Lexus", model: "RX 350h", year: 2023, engine: "HYBRID", engineVolume: 2.5,
    gearbox: "CVT", drive: "AWD", trim: "Luxury", mileageKm: 26100, priceUsd: 67800, depositUsd: 1000,
  }),
  sample("li-l6", {
    city: "Бишкек", brand: "Li Auto", model: "L6", year: 2025, engine: "HYBRID", engineVolume: 1.5,
    gearbox: "AUTOMATIC", drive: "AWD", trim: "Max", priceUsd: 43200, depositUsd: 700, status: "IN_TRANSIT", stage: "CUSTOMS_CLEARANCE", eta: "2027-01-08",
  }),
  sample("toyota-camry", {
    city: "Джалал-Абад", brand: "Toyota", model: "Camry", year: 2024, engine: "HYBRID", engineVolume: 2.5,
    gearbox: "CVT", drive: "FWD", trim: "XLE", mileageKm: 9800, priceUsd: 34700,
  }),
  sample("byd-song-plus", {
    city: "Ош", brand: "BYD", model: "Song Plus DM-i", year: 2024, engine: "HYBRID", engineVolume: 1.5,
    gearbox: "CVT", drive: "FWD", trim: "Flagship", priceUsd: 25600, discountUsd: 900,
  }),
  sample("li-l9", {
    city: "Бишкек", brand: "Li Auto", model: "L9", year: 2024, engine: "HYBRID", engineVolume: 1.5,
    gearbox: "AUTOMATIC", drive: "AWD", trim: "Ultra", mileageKm: 12300, priceUsd: 64500, depositUsd: 1000, status: "RESERVED",
  }),
  sample("li-l7", {
    city: "Джалал-Абад", brand: "Li Auto", model: "L7", year: 2024, engine: "HYBRID", engineVolume: 1.5,
    gearbox: "AUTOMATIC", drive: "AWD", trim: "Pro", priceUsd: 49900, depositUsd: 700, status: "IN_TRANSIT", stage: "SHIPPED", eta: "2027-01-24",
  }),
];

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replaceAll(" ", "_"))}`;

/** Лицензии CC требуют указывать авторов, список выводится в подвале. */
export const PHOTO_CREDITS = [
  { title: "Toyota Land Cruiser 300", author: "Авто Плюс Новости", license: "CC BY 3.0", url: commons("2021 Toyota Land Cruiser 300 (Russia) front view.jpg") },
  { title: "Zeekr 001", author: "User3204", license: "CC BY-SA 4.0", url: commons("2022 Zeekr 001 (front).jpg") },
  { title: "Lexus RX 350h", author: "Dinkun Chen", license: "CC BY-SA 4.0", url: commons("LEXUS RX 350h (AL10, 2022) China.jpg") },
  { title: "Li L6", author: "Matti Blume", license: "CC BY-SA 4.0", url: commons("Li L6, Astana (P1190742).jpg") },
  { title: "Toyota Camry", author: "Dinkun Chen", license: "CC BY-SA 4.0", url: commons("TOYOTA CAMRY (XV80) China (10).jpg") },
  { title: "BYD Song Plus DM-i", author: "User3204", license: "CC BY-SA 4.0", url: commons("2023 BYD Song Plus DM-i (front).jpg") },
  { title: "Li L9", author: "Matti Blume", license: "CC BY-SA 4.0", url: commons("Li L9, Almaty (P1180247).jpg") },
  { title: "Li L7", author: "Matti Blume", license: "CC BY-SA 4.0", url: commons("Li L7, Almaty (P1180149).jpg") },
];
