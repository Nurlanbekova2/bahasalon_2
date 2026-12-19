import { Moderation } from "@/components/admin-listings";
import { AdminPage } from "@/components/admin-page";
import { photoUrl } from "@/lib/cars";
import { getDb } from "@/lib/db";
import { type AdminListing, LISTING_STATUSES, type ListingStatus } from "@/lib/types";

async function load({ searchParams }: Pick<PageProps<"/admin/listings">, "searchParams">) {
  const requested = (await searchParams).status;
  const status = LISTING_STATUSES.find((item) => item === requested) ?? "pending";
  const db = getDb();
  const [rows, groups] = await Promise.all([
    db.privateListing.findMany({
      where: { status },
      // Сначала те, кто дольше ждёт; в разобранных сначала последние решения.
      orderBy: status === "pending" ? { createdAt: "asc" } : { moderatedAt: "desc" },
      take: 100,
      include: { photos: { orderBy: { sortOrder: "asc" }, select: { id: true } } },
    }),
    db.privateListing.groupBy({ by: ["status"], _count: true }),
  ]);
  const counts: Record<ListingStatus, number> = { pending: 0, approved: 0, rejected: 0 };
  for (const group of groups) counts[group.status] = group._count;
  const listings = rows.map(
    (row): AdminListing => ({
      id: row.id,
      status: row.status,
      brand: row.brand,
      model: row.model,
      year: row.year,
      mileageKm: row.mileageKm,
      priceUsd: Number(row.priceUsd),
      engine: row.engineType,
      gearbox: row.transmission,
      drive: row.driveType,
      city: row.city,
      description: row.description,
      sellerName: row.sellerName,
      phone: row.phone,
      createdAt: row.createdAt.toISOString().slice(0, 10),
      photos: row.photos.map((photo) => photoUrl(photo.id)),
    }),
  );
  return <Moderation status={status} counts={counts} listings={listings} />;
}

export default function Page({ searchParams }: PageProps<"/admin/listings">) {
  return <AdminPage load={() => load({ searchParams })} />;
}
