import type { Lang } from "@/lib/types";
import enAbout from "./locales/en/about.json";
import enAccount from "./locales/en/account.json";
import enAdmin from "./locales/en/admin.json";
import enBranches from "./locales/en/branches.json";
import enCar from "./locales/en/car.json";
import enCatalog from "./locales/en/catalog.json";
import enCommon from "./locales/en/common.json";
import enCredit from "./locales/en/credit.json";
import enHome from "./locales/en/home.json";
import enSell from "./locales/en/sell.json";
import enTradeIn from "./locales/en/trade-in.json";
import kgAbout from "./locales/kg/about.json";
import kgAccount from "./locales/kg/account.json";
import kgAdmin from "./locales/kg/admin.json";
import kgBranches from "./locales/kg/branches.json";
import kgCar from "./locales/kg/car.json";
import kgCatalog from "./locales/kg/catalog.json";
import kgCommon from "./locales/kg/common.json";
import kgCredit from "./locales/kg/credit.json";
import kgHome from "./locales/kg/home.json";
import kgSell from "./locales/kg/sell.json";
import kgTradeIn from "./locales/kg/trade-in.json";
import ruAbout from "./locales/ru/about.json";
import ruAccount from "./locales/ru/account.json";
import ruAdmin from "./locales/ru/admin.json";
import ruBranches from "./locales/ru/branches.json";
import ruCar from "./locales/ru/car.json";
import ruCatalog from "./locales/ru/catalog.json";
import ruCommon from "./locales/ru/common.json";
import ruCredit from "./locales/ru/credit.json";
import ruHome from "./locales/ru/home.json";
import ruSell from "./locales/ru/sell.json";
import ruTradeIn from "./locales/ru/trade-in.json";

/** Порядок в переключателе. Первый язык действует по умолчанию. */
export const LANGUAGES: readonly { value: Lang; label: string; name: string; htmlLang: string }[] = [
  { value: "ru", label: "RU", name: "Русский", htmlLang: "ru" },
  // Код кыргызского языка по стандарту: ky, а kg обозначает страну и папку переводов.
  { value: "kg", label: "KG", name: "Кыргызча", htmlLang: "ky" },
  { value: "en", label: "EN", name: "English", htmlLang: "en" },
];

// Общие тексты лежат в корне словаря, тексты страниц под своим ключом: t.nav, t.home.title.
const ru = {
  ...ruCommon, home: ruHome, catalog: ruCatalog, car: ruCar, sell: ruSell,
  credit: ruCredit, tradeIn: ruTradeIn, branches: ruBranches, admin: ruAdmin, about: ruAbout, account: ruAccount,
};

/** Русские файлы задают набор ключей: пропуск в другом языке станет ошибкой типов. */
export type Dict = typeof ru;

const kg: Dict = {
  ...kgCommon, home: kgHome, catalog: kgCatalog, car: kgCar, sell: kgSell,
  credit: kgCredit, tradeIn: kgTradeIn, branches: kgBranches, admin: kgAdmin, about: kgAbout, account: kgAccount,
};
const en: Dict = {
  ...enCommon, home: enHome, catalog: enCatalog, car: enCar, sell: enSell,
  credit: enCredit, tradeIn: enTradeIn, branches: enBranches, admin: enAdmin, about: enAbout, account: enAccount,
};

export const dictionaries: Record<Lang, Dict> = { ru, kg, en };

/** Страницы с собственными заголовком и описанием. */
export type PageKey = "home" | "catalog" | "sell" | "credit" | "tradeIn" | "branches" | "admin" | "about" | "account";

/** Подставляет значения в шаблон вида «до {amount}». */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
}
