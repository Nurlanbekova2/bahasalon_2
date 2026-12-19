"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { AuthNotConfigured, endUserSession, findClientByPhone, startUserSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { hashPassword, verifyPassword } from "@/lib/password";
import { isLimited } from "@/lib/rate-limit";
import { type AccountError, MIN_PASSWORD } from "@/lib/types";

const WINDOW_MS = 15 * 60 * 1000;
/** Такой «хеш» у клиентов, которые оставили заявку, но ещё не регистрировались. */
const NO_PASSWORD = "!";

/** null: вход выполнен. */
export async function enterAccount(_: AccountError | null, form: FormData): Promise<AccountError | null> {
  const phone = normalizePhone(String(form.get("phone") ?? "").slice(0, 30));
  const password = String(form.get("password") ?? "").slice(0, 200);
  const isNew = form.get("mode") === "register";
  if (isNew && form.get("website")) return "unavailable";
  if (!phone) return "phone";

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  try {
    const error = isNew ? await register(form, phone, password, ip) : await signIn(phone, password, ip);
    if (!error) refresh();
    return error;
  } catch (error) {
    console.error("Вход в аккаунт не выполнен:", error);
    return error instanceof AuthNotConfigured ? "setup" : "unavailable";
  }
}

async function signIn(phone: string, password: string, ip: string): Promise<AccountError | null> {
  if (isLimited(`user-login:${phone}`, 5, WINDOW_MS) || isLimited(`user-login-ip:${ip}`, 30, WINDOW_MS)) return "limit";
  const user = await findClientByPhone(phone);
  if (!verifyPassword(password, user?.passwordHash ?? null) || !user) return "credentials";
  await startUserSession(user);
  return null;
}

async function register(form: FormData, phone: string, password: string, ip: string): Promise<AccountError | null> {
  const fullName = String(form.get("name") ?? "").trim().slice(0, 150);
  if (fullName.length < 2) return "name";
  if (password.length < MIN_PASSWORD) return "password";
  if (isLimited(`register:${ip}`, 10, WINDOW_MS)) return "limit";

  const db = getDb();
  const passwordHash = hashPassword(password);
  // Номер мог попасть в базу с заявкой: такому клиенту задаём пароль. Готовые аккаунты не трогаем.
  const { count } = await db.user.updateMany({
    where: { phone, role: "CLIENT", isActive: true, passwordHash: NO_PASSWORD },
    data: { fullName, passwordHash },
  });
  if (count === 0) {
    const created = await db.user.createMany({
      data: [{ role: "CLIENT", fullName, phone, passwordHash }],
      skipDuplicates: true,
    });
    if (created.count === 0) return "taken";
  }
  const user = await findClientByPhone(phone);
  if (!user) return "unavailable";
  await startUserSession(user);
  return null;
}

export async function leaveAccount() {
  await endUserSession();
  refresh();
}
