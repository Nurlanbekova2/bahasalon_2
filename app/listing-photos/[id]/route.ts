import { getAdmin, getClientId } from "@/lib/auth";
import { isUuid } from "@/lib/cars";
import { getDb } from "@/lib/db";

/** Фото объявления в каталоге видят все, остальные только продавец и администратор. */
export async function GET(_: Request, { params }: RouteContext<"/listing-photos/[id]">) {
  const { id } = await params;
  const notFound = new Response(null, { status: 404 });
  if (!isUuid(id)) return notFound;

  const photo = await getDb().listingPhoto.findUnique({
    where: { id },
    select: { contentType: true, data: true, listing: { select: { status: true, publishedAt: true, sellerId: true } } },
  });
  if (!photo) return notFound;
  const { status, publishedAt, sellerId } = photo.listing;
  const isPublic = status === "approved" && publishedAt !== null;
  if (!isPublic && !(sellerId && sellerId === (await getClientId())) && !(await getAdmin())) return notFound;

  return new Response(photo.data, {
    headers: {
      "Content-Type": photo.contentType,
      "Cache-Control": isPublic ? "public, max-age=3600" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
