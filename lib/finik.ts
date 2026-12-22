import "server-only";
import { createSign, createVerify, randomUUID } from "node:crypto";
import { siteUrl } from "./google";

// Платежи Finik по FINIK_INTEGRATION_GUIDE.md. Подпись та же, что у @mancho.devs/authorizer, но без
// самой библиотеки: она печатает в журнал сервера API-ключ и данные каждого платежа.

const ENV = process.env.FINIK_ENV === "prod" ? "prod" : "beta";
const HOST = ENV === "prod" ? "api.acquiring.averspay.kg" : "beta.api.acquiring.averspay.kg";
const PAYMENT_PATH = "/v1/payment";
const WEBHOOK_PATH = "/api/finik/webhook";
const MAX_AGE_MS = 5 * 60 * 1000;

/** Публичные ключи Finik: ими проверяется подпись уведомлений. */
const PUBLIC_KEYS = {
  prod: `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAuF/PUmhMPPidcMxhZBPb
BSGJoSphmCI+h6ru8fG8guAlcPMVlhs+ThTjw2LHABvciwtpj51ebJ4EqhlySPyT
hqSfXI6Jp5dPGJNDguxfocohaz98wvT+WAF86DEglZ8dEsfoumojFUy5sTOBdHEu
g94B4BbrJvjmBa1YIx9Azse4HFlWhzZoYPgyQpArhokeHOHIN2QFzJqeriANO+wV
aUMta2AhRVZHbfyJ36XPhGO6A5FYQWgjzkI65cxZs5LaNFmRx6pjnhjIeVKKgF99
4OoYCzhuR9QmWkPl7tL4Kd68qa/xHLz0Psnuhm0CStWOYUu3J7ZpzRK8GoEXRcr8
tQIDAQAB
-----END PUBLIC KEY-----`,
  beta: `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAwlrlKz/8gLWd1ARWGA/8
o3a3Qy8G+hPifyqiPosiTY6nCHovANMIJXk6DH4qAqqZeLu8pLGxudkPbv8dSyG7
F9PZEAryMPzjoB/9P/F6g0W46K/FHDtwTM3YIVvstbEbL19m8yddv/xCT9JPPJTb
LsSTVZq5zCqvKzpupwlGS3Q3oPyLAYe+ZUn4Bx2J1WQrBu3b08fNaR3E8pAkCK27
JqFnP0eFfa817VCtyVKcFHb5ij/D0eUP519Qr/pgn+gsoG63W4pPHN/pKwQUUiAy
uLSHqL5S2yu1dffyMcMVi9E/Q2HCTcez5OvOllgOtkNYHSv9pnrMRuws3u87+hNT
ZwIDAQAB
-----END PUBLIC KEY-----`,
};

type Json = Record<string, unknown>;
export type FinikWebhook = { transactionId?: string; status?: string; amount?: number; data?: { metadata?: string | Json } };

/** Строка, которую подписывают обе стороны: метод, путь, заголовки и тело с ключами по алфавиту. */
function payload(path: string, host: string, apiHeaders: Record<string, string>, body: Json): string {
  const headers = Object.keys(apiHeaders).sort().map((key) => `${key}:${apiHeaders[key]}`);
  const sorted = Object.fromEntries(Object.entries(body).sort(([a], [b]) => a.localeCompare(b)));
  return ["post", path, [`host:${host}`, ...headers].join("&"), JSON.stringify(sorted)].join("\n");
}

/** Что оплачивают: бронь автомобиля салона или оплата по объявлению частного продавца. */
export type FinikKind = "booking" | "listing";

/** Создаёт платёж и возвращает адрес страницы Finik с QR-кодом. */
export async function createFinikPayment({ amount, workId, userId, description, kind = "booking" }: {
  amount: number;
  workId: string;
  userId: string;
  description: string;
  kind?: FinikKind;
}): Promise<string> {
  const { FINIK_API_KEY: apiKey, FINIK_ACCOUNT_ID: accountId, FINIK_PRIVATE_KEY: privateKey } = process.env;
  if (!apiKey || !accountId) throw new Error("В .env не заданы FINIK_API_KEY и FINIK_ACCOUNT_ID");
  if (ENV === "prod" && !privateKey) throw new Error("В .env не задан FINIK_PRIVATE_KEY, для prod он обязателен");

  // На хостинге адрес можно задать явно, иначе берём тот, по которому открыт сайт.
  const configured = (process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL)?.replace(/\/$/, "");
  const address = async (path: string) => (configured ? configured + path : siteUrl(path));
  // Уведомление об оплате Finik шлёт со своих серверов: адрес должен открываться из интернета.
  // На своём компьютере в FINIK_WEBHOOK_URL указывают публичный адрес туннеля (например, https://xxxx.trycloudflare.com),
  // а покупатель после оплаты всё равно вернётся на адрес, с которого открыл сайт.
  const webhookBase = process.env.FINIK_WEBHOOK_URL?.replace(/\/$/, "");
  const webhookUrl = webhookBase ? webhookBase + WEBHOOK_PATH : await address(WEBHOOK_PATH);
  if (/\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(webhookUrl)) {
    console.warn(`Finik не сможет сообщить об оплате на ${webhookUrl}: адрес недоступен из интернета. Укажите публичный адрес в FINIK_WEBHOOK_URL.`);
  }
  const paymentId = randomUUID();
  const body = {
    Amount: amount,
    CardType: "FINIK_QR",
    PaymentId: paymentId,
    RedirectUrl: await address(`/payment?${kind}=${workId}`),
    Data: {
      accountId,
      merchantCategoryCode: "0742",
      name_en: "Baha 777",
      description,
      webhookUrl,
      metadata: JSON.stringify({ userId, workId, paymentId, kind }),
    },
  };
  const apiHeaders = { "x-api-key": apiKey, "x-api-timestamp": String(Date.now()) };
  const signature =
    ENV === "prod" && createSign("SHA256").update(payload(PAYMENT_PATH, HOST, apiHeaders, body)).sign(privateKey!.trim(), "base64");

  const response = await fetch(`https://${HOST}${PAYMENT_PATH}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...apiHeaders, ...(signature && { signature }) },
    body: JSON.stringify(body),
    redirect: "manual",
    signal: AbortSignal.timeout(15_000),
  });
  // В адресе есть status=failed: это часть ссылки на случай неудачи, а не отказ.
  const paymentUrl = response.headers.get("location");
  if (response.status !== 302 || !paymentUrl) {
    throw new Error(`Finik ответил ${response.status}: ${(await response.text()).slice(0, 500)}`);
  }
  return paymentUrl;
}

/** Уведомление действительно от Finik и отправлено только что. */
export function isFinikWebhook(request: Request, body: Json): boolean {
  const signature = request.headers.get("signature");
  const timestamp = request.headers.get("x-api-timestamp");
  if (!signature || !timestamp || !(Math.abs(Date.now() - Number(timestamp)) <= MAX_AGE_MS)) return false;
  // За прокси хостинга исходный адрес сайта приходит в x-forwarded-host.
  return ["x-forwarded-host", "host"].some((name) => {
    const host = request.headers.get(name);
    if (!host) return false;
    const data = payload(WEBHOOK_PATH, host, { "x-api-timestamp": timestamp }, body);
    return createVerify("SHA256").update(data).verify(PUBLIC_KEYS[ENV], signature, "base64");
  });
}
