/** Марки автомобилей: одно написание на весь сайт и логотипы из public/brands (набор car-logos-dataset). */

/** Ключ: имя файла логотипа, значение: как пишется марка. */
const LOGOS: Record<string, string> = {
  aito: "AITO", audi: "Audi", bmw: "BMW", byd: "BYD", changan: "Changan", chery: "Chery", chevrolet: "Chevrolet",
  exeed: "Exeed", ford: "Ford", geely: "Geely", haval: "Haval", honda: "Honda", hongqi: "Hongqi", hyundai: "Hyundai",
  kia: "Kia", "land-rover": "Land Rover", lexus: "Lexus", "li-auto": "Li Auto", "lynk-and-co": "Lynk & Co",
  mazda: "Mazda", "mercedes-benz": "Mercedes-Benz", mitsubishi: "Mitsubishi", nio: "NIO", nissan: "Nissan",
  porsche: "Porsche", subaru: "Subaru", tank: "Tank", tesla: "Tesla", toyota: "Toyota", volkswagen: "Volkswagen",
  voyah: "Voyah", xpeng: "XPeng", zeekr: "Zeekr",
};

/** Как марку часто пишут продавцы (ключ после brandSlug), и какой логотип это на самом деле. */
const ALIASES: Record<string, string> = {
  hyunday: "hyundai", hundai: "hyundai", hyundia: "hyundai", "хендай": "hyundai", "хундай": "hyundai", "хёндэ": "hyundai",
  mercedes: "mercedes-benz", benz: "mercedes-benz", "mercedes-bens": "mercedes-benz", mb: "mercedes-benz", "мерседес": "mercedes-benz",
  "тойота": "toyota", "тоета": "toyota", "лексус": "lexus", "бмв": "bmw", "ауди": "audi", "киа": "kia", "хонда": "honda",
  "ниссан": "nissan", "мазда": "mazda", "субару": "subaru", "мицубиси": "mitsubishi", "мицубиши": "mitsubishi",
  "порше": "porsche", "тесла": "tesla", "форд": "ford", "шевроле": "chevrolet", "фольксваген": "volkswagen",
  vw: "volkswagen", "land-rover-range-rover": "land-rover", "range-rover": "land-rover", landrover: "land-rover",
  "lynk-co": "lynk-and-co", lynkco: "lynk-and-co", "li": "li-auto", lixiang: "li-auto", "li-xiang": "li-auto",
  "джили": "geely", "чери": "chery", "хавал": "haval", "бид": "byd", "зикр": "zeekr",
};

/** Имя для сравнения: марка строчными, пробелы через дефис. */
export const brandSlug = (brand: string) => brand.trim().toLowerCase().replace(/\s*&\s*/g, "-and-").replace(/\s+/g, "-");

const logoKey = (brand: string) => {
  const slug = brandSlug(brand);
  return ALIASES[slug] ?? slug;
};

/**
 * Одно написание марки: «toyota», «TOYOTA» и «Тойота» дают «Toyota», «Hyunday» даёт «Hyundai».
 * Неизвестную марку пишем с заглавной буквы, как её ввели.
 */
export function brandName(brand: string): string {
  const key = logoKey(brand);
  if (key in LOGOS) return LOGOS[key];
  return tidyName(brand);
}

/** Название, набранное строчными («land cruiser»), с заглавных букв. Написанное иначе («RAV4», «bZ4X») не трогаем. */
export function tidyName(name: string): string {
  const clean = name.trim().replace(/\s+/g, " ");
  return clean === clean.toLowerCase() ? clean.replace(/(^|[\s-])\p{L}/gu, (letter) => letter.toUpperCase()) : clean;
}

/** Все марки, для которых на сайте есть логотип. */
export const LOGO_BRANDS = Object.values(LOGOS);

/** Адрес логотипа марки или null, если его нет. */
export function brandImage(brand: string): string | null {
  const key = logoKey(brand);
  return key in LOGOS ? `/brands/${key}.webp` : null;
}
