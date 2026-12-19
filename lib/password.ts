import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;

/** Формат: scrypt$соль$хеш. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, KEY_LENGTH).toString("hex")}`;
}

/** Без хеша считает то же самое вхолостую, чтобы время ответа не выдавало, есть ли такой номер. */
export function verifyPassword(password: string, stored: string | null): boolean {
  const [scheme, salt, hash] = (stored ?? "").split("$");
  const valid = scheme === "scrypt" && Boolean(salt) && hash?.length === KEY_LENGTH * 2;
  const expected = valid ? Buffer.from(hash, "hex") : Buffer.alloc(KEY_LENGTH);
  return timingSafeEqual(scryptSync(password, valid ? salt : "-", KEY_LENGTH), expected) && valid;
}
