import { fill, type Dict } from "@/app/i18n";
import { countryByCode } from "./phone";
import type { Currency, Lang } from "./types";

const NBSP = "\u00a0";

/** Своя группировка вместо Intl: одинаковый результат на сервере и в браузере. */
export function formatNumber(value: number, lang: Lang, fraction = 0): string {
  const [int, dec] = value.toFixed(fraction).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, lang === "en" ? "," : NBSP);
  return dec ? `${grouped}${lang === "en" ? "." : ","}${dec}` : grouped;
}

export function formatMoney(usd: number, currency: Currency, rate: number | null, lang: Lang, t: Dict): string {
  if (currency === "KGS" && rate) return `${formatNumber(Math.round(usd * rate), lang)}${NBSP}${t.format.som}`;
  return `$${formatNumber(Math.round(usd), lang)}`;
}

export function formatDay(iso: string, t: Dict): string {
  const [, month, day] = iso.split("-").map(Number);
  return fill(t.format.date, { day, month: t.format.months[month - 1] });
}

/** Номер в формате +996XXXXXXXXX или null. Принимает 0XXX…, 996… и международные номера с «+». */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (/^0\d{9}$/.test(digits)) return `+996${digits.slice(1)}`;
  if (/^996\d{9}$/.test(digits)) return `+${digits}`;
  if (/^[2-9]\d{8}$/.test(digits) && !input.includes("+")) return `+996${digits}`;
  if (input.trim().startsWith("+") && !digits.startsWith("996") && /^\d{10,15}$/.test(digits)) {
    // Для стран из списка (lib/phone.ts) длина номера известна точно.
    const country = countryByCode(digits);
    return !country || digits.length === country.code.length + country.length ? `+${digits}` : null;
  }
  return null;
}

/** Адрес чата WhatsApp. phone: номер в формате +996XXXXXXXXX. */
export const whatsappHref = (phone: string, text = "") =>
  `https://wa.me/${phone.replace(/\D/g, "")}${text && `?text=${encodeURIComponent(text)}`}`;

/** +996 555 123 456. Номера других стран показываем как есть. */
export const formatPhone = (phone: string) => phone.replace(/^\+996(\d{3})(\d{3})(\d{3})$/, "+996 $1 $2 $3");

/** Аннуитетный платёж; при нулевой ставке сумма делится поровну. */
export function monthlyPayment(principal: number, annualRate: number, months: number): number {
  const r = annualRate / 100 / 12;
  return r === 0 ? principal / months : (principal * r) / (1 - (1 + r) ** -months);
}
