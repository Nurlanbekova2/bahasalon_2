import "server-only";
import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { getDb } from "./db";
import type { GoogleProfile } from "./google";
import type { SiteUser } from "./types";

const COOKIE = "baha_admin";
const SESSION_MS = 12 * 60 * 60 * 1000;
const USER_COOKIE = "baha_user";
/** Имя вошедшего для шапки. Только подсказка интерфейсу: права проверяются по USER_COOKIE. */
const NAME_COOKIE = "baha_name";
const USER_SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_COOKIE = "baha_admin_code";
const CODE_MS = 5 * 60 * 1000;
const CHAT_COOKIE = "baha_admin_chat";
const LINK_COOKIE = "baha_admin_link";
const LINK_MS = 15 * 60 * 1000;
/** Администратор входит по email, а телефон в таблице обязателен. Настоящие номера начинаются с «+». */
const ADMIN_PHONE = "admin";

export class AuthNotConfigured extends Error {}

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new AuthNotConfigured("AUTH_SECRET не задан или короче 32 символов");
  return value;
}

/** Пароль входит в подпись: после его смены старые сессии перестают работать. */
const sign = (payload: string, password: string) =>
  createHmac("sha256", secret()).update(`${payload}.${password}`).digest("hex");

/** Email и пароль администратора заданы в .env, в базе их нет. */
function credentials(): { email: string; password: string } {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new AuthNotConfigured("В .env не заданы ADMIN_EMAIL и ADMIN_PASSWORD");
  return { email, password };
}
const signAdmin = (payload: string) => {
  const { email, password } = credentials();
  return sign(payload, `${email}:${password}`);
};

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export function checkAdminPassword(email: string, password: string): boolean {
  const expected = credentials();
  const sameEmail = isSame(digest(email.trim().toLowerCase()), digest(expected.email));
  return isSame(digest(password), digest(expected.password)) && sameEmail;
}

const adminFields = { id: true, fullName: true, telegramChatId: true } as const;
const findAdmin = ({ id }: { id: string }) =>
  getDb().user.findFirst({ where: { id, phone: ADMIN_PHONE, isActive: true, role: "OWNER" }, select: adminFields });
type AdminUser = NonNullable<Awaited<ReturnType<typeof findAdmin>>>;

/** Запись администратора в базе: на неё ссылаются решения по объявлениям и журнал. Создаётся при первом входе. */
export const ensureAdmin = () =>
  getDb().user.upsert({
    where: { phone: ADMIN_PHONE },
    update: { email: credentials().email },
    create: { role: "OWNER", fullName: "Администратор", phone: ADMIN_PHONE, email: credentials().email, passwordHash: "!", twoFactorEnabled: true },
    select: adminFields,
  });

function isSame(left: string, right: string): boolean {
  const [a, b] = [Buffer.from(left), Buffer.from(right)];
  return a.length === b.length && timingSafeEqual(a, b);
}

async function setCookie(name: string, value: string, expires: number, httpOnly = true) {
  (await cookies()).set(name, value, {
    httpOnly,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  });
}

/** Разбирает cookie вида id.срок.подпись и находит её владельца. */
async function readCookie<User>(name: string, find: (where: { id: string }) => Promise<User | null>) {
  const [id, expires, signature] = ((await cookies()).get(name)?.value ?? "").split(".");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !signature || !(Number(expires) > Date.now())) return null;
  const user = await find({ id });
  return user && { user, payload: `${id}.${expires}`, signature };
}

/**
 * Первый шаг входа пройден: возвращает код для Telegram. Самого кода в cookie нет, только
 * подпись с ним, а подобрать её без AUTH_SECRET нельзя. Чат тоже под подписью.
 */
export async function startCodeStep(user: AdminUser, chatId: string): Promise<string> {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const expires = Date.now() + CODE_MS;
  const payload = `${user.id}.${expires}`;
  await setCookie(CODE_COOKIE, `${payload}.${signAdmin(`code.${code}.${chatId}.${payload}`)}`, expires);
  await setCookie(CHAT_COOKIE, chatId, expires);
  return code;
}

/** Кто сейчас вводит код. null: срок истёк или пароль ещё не введён. */
export async function getCodeStep() {
  const step = await readCookie(CODE_COOKIE, findAdmin);
  const chatId = (await cookies()).get(CHAT_COOKIE)?.value ?? "";
  return step && {
    user: step.user,
    chatId,
    matches: (code: string) => isSame(signAdmin(`code.${code}.${chatId}.${step.payload}`), step.signature),
  };
}

/** Пароль верный, но боту ещё не писали: cookie разрешает ждать сообщения. */
export async function startLinkStep(user: AdminUser) {
  const expires = Date.now() + LINK_MS;
  const payload = `${user.id}.${expires}`;
  await setCookie(LINK_COOKIE, `${payload}.${signAdmin(`link.${payload}`)}`, expires);
}

export async function getLinkStep(): Promise<AdminUser | null> {
  const step = await readCookie(LINK_COOKIE, findAdmin);
  return step && isSame(signAdmin(`link.${step.payload}`), step.signature) ? step.user : null;
}

/** Верный код доказал, что чат принадлежит администратору. Дальше коды идут только туда. */
export async function linkTelegram(user: AdminUser, chatId: string) {
  await getDb().user.update({ where: { id: user.id }, data: { telegramChatId: BigInt(chatId) } });
}

export async function startSession(user: AdminUser) {
  const expires = Date.now() + SESSION_MS;
  const payload = `${user.id}.${expires}`;
  const store = await cookies();
  for (const name of [CODE_COOKIE, CHAT_COOKIE, LINK_COOKIE]) store.delete(name);
  await setCookie(COOKIE, `${payload}.${signAdmin(payload)}`, expires);
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** Текущий администратор. Роль и активность проверяются в базе при каждом запросе, один раз на всю страницу. */
export const getAdmin = cache(async (): Promise<{ id: string; fullName: string } | null> => {
  // Без настроек войти нельзя, а форма входа объяснит, чего не хватает.
  const { ADMIN_EMAIL, ADMIN_PASSWORD, AUTH_SECRET } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !AUTH_SECRET) return null;
  const session = await readCookie(COOKIE, findAdmin);
  if (!session || !isSame(signAdmin(session.payload), session.signature)) return null;
  return { id: session.user.id, fullName: session.user.fullName };
});

/** Сотрудники входят только через админку с кодом из Telegram, поэтому здесь одни клиенты. */
const findClient = (where: { id: string } | { phone: string }) =>
  getDb().user.findFirst({
    where: { ...where, isActive: true, role: "CLIENT" },
    select: { id: true, fullName: true, phone: true, email: true, passwordHash: true },
  });
export const findClientByPhone = (phone: string) => findClient({ phone });

export async function startUserSession(user: NonNullable<Awaited<ReturnType<typeof findClient>>>) {
  const expires = Date.now() + USER_SESSION_MS;
  const payload = `${user.id}.${expires}`;
  await setCookie(USER_COOKIE, `${payload}.${sign(`user.${payload}`, user.passwordHash)}`, expires);
  await setCookie(NAME_COOKIE, user.fullName, expires, false);
}

/** Вход или регистрация через Google. false: пользователь заблокирован. */
export async function enterWithGoogle({ googleId, email, fullName }: GoogleProfile): Promise<boolean> {
  // "google" не является хешем, поэтому войти по паролю в такой аккаунт нельзя.
  const { id } = await getDb().user.upsert({
    where: { googleId },
    update: { email },
    create: { role: "CLIENT", googleId, email, fullName, passwordHash: "google" },
    select: { id: true },
  });
  const user = await findClient({ id });
  if (user) await startUserSession(user);
  return Boolean(user);
}

export async function endUserSession() {
  const store = await cookies();
  store.delete(USER_COOKIE);
  store.delete(NAME_COOKIE);
}

/** Вошедший пользователь сайта или null. */
async function readClient() {
  if (!process.env.AUTH_SECRET) return null;
  const session = await readCookie(USER_COOKIE, findClient);
  if (!session || !isSame(sign(`user.${session.payload}`, session.user.passwordHash), session.signature)) return null;
  return session.user;
}

export async function getUser(): Promise<SiteUser | null> {
  const user = await readClient();
  return user && { fullName: user.fullName, phone: user.phone, email: user.email };
}

export const getClientId = async (): Promise<string | null> => (await readClient())?.id ?? null;

/** Куда вернуть посетителя после входа. Чужие адреса не принимаем. */
export const safeNext = (value: unknown): string =>
  typeof value === "string" && /^\/(sell|cars\/[\w-]+|payment\?(booking|listing)=[\da-f-]{36})$/i.test(value) ? value : "/account";
