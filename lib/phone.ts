/** Страны для ввода телефона: код, сколько цифр после кода и как их группировать. Кыргызстан первым, он по умолчанию. */
export type PhoneCountry = { iso: string; code: string; length: number; groups: number[] };

export const PHONE_COUNTRIES: readonly PhoneCountry[] = [
  { iso: "KG", code: "996", length: 9, groups: [3, 3, 3] },
  { iso: "KZ", code: "7", length: 10, groups: [3, 3, 2, 2] },
  { iso: "RU", code: "7", length: 10, groups: [3, 3, 2, 2] },
  { iso: "UZ", code: "998", length: 9, groups: [2, 3, 2, 2] },
  { iso: "TJ", code: "992", length: 9, groups: [2, 3, 2, 2] },
  { iso: "TR", code: "90", length: 10, groups: [3, 3, 2, 2] },
  { iso: "AE", code: "971", length: 9, groups: [2, 3, 4] },
  { iso: "CN", code: "86", length: 11, groups: [3, 4, 4] },
  { iso: "KR", code: "82", length: 10, groups: [2, 4, 4] },
  { iso: "US", code: "1", length: 10, groups: [3, 3, 4] },
];

export const DEFAULT_COUNTRY = PHONE_COUNTRIES[0];

/** 555123456 → «555 123 456» по группам страны. */
export function groupDigits(digits: string, groups: number[]): string {
  const parts: string[] = [];
  let at = 0;
  for (const size of groups) {
    if (at >= digits.length) break;
    parts.push(digits.slice(at, at + size));
    at += size;
  }
  if (at < digits.length) parts.push(digits.slice(at));
  return parts.join(" ");
}

/**
 * Номер в страну и цифры после кода. Понимает +996…, 996…, 0555… (местный номер Кыргызстана) и номер без кода.
 * Казахстан и Россия делят код +7: номера Казахстана начинаются с 6 или 7.
 */
export function splitPhone(input: string): { country: PhoneCountry; digits: string } {
  const digits = input.replace(/\D/g, "");
  const plus = input.trim().startsWith("+");
  if (!plus && /^0\d{9}$/.test(digits)) return { country: DEFAULT_COUNTRY, digits: digits.slice(1) };
  if (plus || digits.length > DEFAULT_COUNTRY.length) {
    const found = [...PHONE_COUNTRIES]
      .sort((a, b) => b.code.length - a.code.length)
      .find((country) => digits.startsWith(country.code) && digits.length - country.code.length <= country.length);
    if (found) {
      const rest = digits.slice(found.code.length);
      const country = found.code === "7" ? PHONE_COUNTRIES.find((c) => c.iso === (/^[67]/.test(rest) ? "KZ" : "RU"))! : found;
      return { country, digits: rest };
    }
  }
  // Местный номер Кыргызстана с нулём впереди (0555…), даже если цифр набрали лишних.
  return { country: DEFAULT_COUNTRY, digits: digits.replace(/^0/, "").slice(0, DEFAULT_COUNTRY.length) };
}

/** Страна с этим кодом, если номер с таким кодом должен иметь точную длину. */
export const countryByCode = (digits: string) =>
  [...PHONE_COUNTRIES].sort((a, b) => b.code.length - a.code.length).find((country) => digits.startsWith(country.code));
