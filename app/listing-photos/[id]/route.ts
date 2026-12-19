import { getAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/cars";
import { getDb } from "@/lib/db";

/** Фото одобренного объявления видят все, остальные только администратор. */
export async function GET(_: Request, { params }: RouteContext<"/listing-photos/[id]">) {
  const { id } = await params;
  const notFound = new Response(null, { status: 404 });
  if (!isUuid(id)) return notFound;

  const photo = await getDb().listingPhoto.findUnique({
    where: { id },
    select: { contentType: true, data: true, listing: { select: { status: true } } },
  });
  if (!photo) return notFound;
  const isPublic = photo.listing.status === "approved";
  if (!isPublic && !(await getAdmin())) return notFound;

  return new Response(photo.data, {
    headers: {
      "Content-Type": photo.contentType,
      "Cache-Control": isPublic ? "public, max-age=3600" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
