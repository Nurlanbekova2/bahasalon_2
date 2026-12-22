import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";

/** Этот путь записан в консоли Google, менять его нужно в обоих местах. */
const CALLBACK = "/api/auth/callback/google";
const COOKIE = "baha_google";
const FLOW_SECONDS = 10 * 60;

export type GoogleProfile = { googleId: string; email: string; fullName: string };

function keys() {
  const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET_ID: secret } = process.env;
  if (!id || !secret) throw new Error("В .env не заданы GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET_ID");
  return { id, secret };
}

/** Адрес сайта, который видит посетитель. Подделать его бесполезно: Google вернёт только на записанный у него адрес. */
export async function siteUrl(path: string): Promise<string> {
  const list = await headers();
  const protocol = list.get("x-forwarded-proto")?.split(",")[0].trim() ?? "http";
  return `${protocol}://${list.get("x-forwarded-host") ?? list.get("host")}${path}`;
}

/** Начинает вход и возвращает адрес страницы Google. next: куда вернуться потом. */
export async function startGoogle(next: string): Promise<string> {
  const { id } = keys();
  const [state, verifier] = [randomBytes(24).toString("base64url"), randomBytes(32).toString("base64url")];
  // lax: cookie должна прийти обратно при переходе с сайта Google.
  (await cookies()).set(COOKIE, `${state}.${verifier}.${next}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: FLOW_SECONDS,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: id,
    redirect_uri: await siteUrl(CALLBACK),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  })}`;
}

/** Завершает вход. Бросает ошибку, если ответ не от того входа, который начали в этом браузере. */
export async function finishGoogle(params: URLSearchParams): Promise<{ profile: GoogleProfile; next: string }> {
  const store = await cookies();
  const [state, verifier, next] = (store.get(COOKIE)?.value ?? "").split(".");
  store.delete(COOKIE);
  const code = params.get("code");
  if (!state || state !== params.get("state") || !code) throw new Error("Вход через Google начат не здесь или устарел");

  const { id, secret } = keys();
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: id, client_secret: secret, code, code_verifier: verifier,
      grant_type: "authorization_code", redirect_uri: await siteUrl(CALLBACK),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(`Google ответил ${response.status}: ${body.error}`);

  // Подпись токена не проверяем: он получен напрямую от Google по HTTPS, через браузер не проходил.
  const token = JSON.parse(Buffer.from(String(body.id_token).split(".")[1], "base64url").toString("utf8"));
  const issued = ["https://accounts.google.com", "accounts.google.com"].includes(token.iss) && token.aud === id;
  if (!issued || !(token.exp * 1000 > Date.now()) || !token.sub || !token.email || !token.email_verified) {
    throw new Error("Google прислал неподходящий токен");
  }
  const email = String(token.email).slice(0, 120);
  return {
    profile: { googleId: String(token.sub), email, fullName: String(token.name || email.split("@")[0]).trim().slice(0, 150) },
    next,
  };
}
