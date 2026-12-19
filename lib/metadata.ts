import type { Metadata } from "next";
import { dictionaries, type PageKey } from "@/app/i18n";

/** Сервер отдаёт страницы на русском, при смене языка заголовок меняет usePageTitle. */
export function pageMetadata(page: PageKey): Metadata {
  const { title, description } = dictionaries.ru[page].meta;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", locale: "ru_KG", alternateLocale: "ky_KG", siteName: "Баха 777" },
  };
}
