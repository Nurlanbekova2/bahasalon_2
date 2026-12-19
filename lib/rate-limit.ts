import "server-only";

const hits = new Map<string, number[]>();

/**
 * Не больше limit событий за окно. Счётчик живёт в памяти процесса: при нескольких
 * экземплярах сервера его нужно перенести в Redis.
 */
export function isLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (hits.size > 10_000) hits.clear();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  const limited = recent.length >= limit;
  if (!limited) recent.push(now);
  hits.set(key, recent);
  return limited;
}
