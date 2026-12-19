import "server-only";

async function call(method: string, params: Record<string, unknown> = {}) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN не задан");
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
    signal: AbortSignal.timeout(10_000),
  });
  const body = await response.json();
  if (!body.ok) throw new Error(`Telegram ответил ${response.status}: ${body.description}`);
  return body.result;
}

/** Сообщение от бота. Боту можно писать только тем, кто сам нажал «Старт». */
export async function sendTelegram(chatId: string, text: string): Promise<void> {
  await call("sendMessage", { chat_id: chatId, text });
}

/** Имя бота без «@». */
export const telegramBotName = async (): Promise<string> => (await call("getMe")).username;

/** Личный чат, который написал боту последним. Telegram помнит сообщения сутки. null: боту ещё не писали. */
export async function findTelegramChat(): Promise<string | null> {
  let chatId: string | null = null;
  // Telegram отдаёт по 100 событий, старые пролистываем.
  for (let offset = 0, page = 0; page < 10; page++) {
    const updates = await call("getUpdates", { offset, timeout: 0, allowed_updates: ["message"] });
    for (const { message } of updates) {
      if (message?.chat.type === "private") chatId = String(message.chat.id);
    }
    if (updates.length < 100) break;
    offset = updates.at(-1).update_id + 1;
  }
  return chatId;
}
