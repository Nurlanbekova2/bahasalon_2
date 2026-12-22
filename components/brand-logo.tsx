/** Цветные логотипы марок в public/brands, из набора car-logos-dataset. Имя файла: марка строчными, пробелы через дефис. */
const IMAGES = new Set([
  "aito", "audi", "bmw", "byd", "changan", "chery", "chevrolet", "exeed", "ford", "geely", "haval", "honda", "hongqi",
  "hyundai", "kia", "land-rover", "lexus", "li-auto", "lynk-and-co", "mazda", "mercedes-benz", "mitsubishi", "nio",
  "nissan", "porsche", "subaru", "tank", "tesla", "toyota", "volkswagen", "voyah", "xpeng", "zeekr",
]);

const slug = (brand: string) => brand.trim().toLowerCase().replace(/\s*&\s*/g, "-and-").replace(/\s+/g, "-");

/** Адрес логотипа марки или null, если его нет. */
export function brandImage(brand: string): string | null {
  const name = slug(brand);
  return IMAGES.has(name) ? `/brands/${name}.webp` : null;
}
