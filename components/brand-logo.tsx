/** Цветные логотипы марок в public/brands, из набора car-logos-dataset. Ключ: имя файла, значение: как пишется марка. */
const LOGOS: Record<string, string> = {
  aito: "AITO", audi: "Audi", bmw: "BMW", byd: "BYD", changan: "Changan", chery: "Chery", chevrolet: "Chevrolet",
  exeed: "Exeed", ford: "Ford", geely: "Geely", haval: "Haval", honda: "Honda", hongqi: "Hongqi", hyundai: "Hyundai",
  kia: "Kia", "land-rover": "Land Rover", lexus: "Lexus", "li-auto": "Li Auto", "lynk-and-co": "Lynk & Co",
  mazda: "Mazda", "mercedes-benz": "Mercedes-Benz", mitsubishi: "Mitsubishi", nio: "NIO", nissan: "Nissan",
  porsche: "Porsche", subaru: "Subaru", tank: "Tank", tesla: "Tesla", toyota: "Toyota", volkswagen: "Volkswagen",
  voyah: "Voyah", xpeng: "XPeng", zeekr: "Zeekr",
};

/** Имя файла логотипа: марка строчными, пробелы через дефис. «toyota» и «Toyota» дают одно и то же. */
export const brandSlug = (brand: string) => brand.trim().toLowerCase().replace(/\s*&\s*/g, "-and-").replace(/\s+/g, "-");

/** Все марки, для которых на сайте есть логотип. */
export const LOGO_BRANDS = Object.values(LOGOS);

/** Адрес логотипа марки или null, если его нет. */
export function brandImage(brand: string): string | null {
  const name = brandSlug(brand);
  return name in LOGOS ? `/brands/${name}.webp` : null;
}
