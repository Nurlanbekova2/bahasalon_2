import { isUuid } from "@/lib/cars";
import { getDb } from "@/lib/db";

/** Фото машины салона, загруженное через админ-панель. Новое фото всегда получает новый адрес, поэтому кеш вечный. */
export async function GET(_: Request, { params }: RouteContext<"/car-photos/[id]">) {
  const { id } = await params;
  const photo = isUuid(id) ? await getDb().vehicleMediaFile.findUnique({ where: { mediaId: id } }) : null;
  if (!photo) return new Response(null, { status: 404 });
  return new Response(photo.data, {
    headers: {
      "Content-Type": photo.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
