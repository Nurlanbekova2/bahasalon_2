import type { Metadata } from "next";
import { dictionaries, type PageKey } from "@/app/i18n";

/** Превью ссылки в мессенджерах: файл app/opengraph-image.jpg. Своё openGraph у страницы заменяет общее целиком, поэтому картинка указана здесь. */
const SHARE_IMAGE = { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Баха 777: автосалон в Кыргызстане" };

/** Сервер отдаёт страницы на русском, при смене языка заголовок меняет usePageTitle. */
export function pageMetadata(page: PageKey): Metadata {
  const { title, description } = dictionaries.ru[page].meta;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", locale: "ru_KG", alternateLocale: "ky_KG", siteName: "Баха 777", images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE] },
  };
}
