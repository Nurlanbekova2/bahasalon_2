/** Ссылки 2ГИС: проверка и координаты из них. Работает и на сервере, и в браузере. */

type LatLng = { lat: number; lng: number };

const HOST = /(^|\.)2gis\.(kg|ru|com|kz|uz|ae|cy)$/;

/** Ссылка на 2ГИС (в том числе короткая go.2gis.com) или null, если это не 2ГИС. */
export function cleanTwoGisUrl(input: string): string | null {
  try {
    const url = new URL(input.trim());
    return url.protocol === "https:" && HOST.test(url.hostname) ? url.toString() : null;
  } catch {
    return null;
  }
}

const pair = (lng: string, lat: string): LatLng | null => {
  const point = { lat: Number(lat), lng: Number(lng) };
  return Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180 ? point : null;
};

/**
 * Точка из ссылки 2ГИС. В пути после /firm/<id>/ стоит само место («долгота,широта»),
 * а m=… в адресе только центр карты, поэтому его берём, лишь если места в пути нет.
 */
export function twoGisPoint(link: string): LatLng | null {
  const text = decodeURIComponent(link);
  const place = text.match(/\/firm\/\d+\/(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (place) return pair(place[1], place[2]);
  const view = text.match(/[?&]m=(-?\d+\.\d+),(-?\d+\.\d+)/);
  return view ? pair(view[1], view[2]) : null;
}

/** Куда ведёт короткая ссылка go.2gis.com. Для остальных ссылок сама ссылка. */
export async function expandTwoGisUrl(url: string): Promise<string> {
  if (new URL(url).hostname !== "go.2gis.com") return url;
  try {
    const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5000) });
    return response.headers.get("location") ?? url;
  } catch {
    return url;
  }
}
