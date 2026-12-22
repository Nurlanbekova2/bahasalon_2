import { type RequestCounts, Moderation } from "@/components/admin-listings";
import { LeadList } from "@/components/admin-manage";
import { AdminPage } from "@/components/admin-page";
import { getLeads, readPage } from "@/lib/admin";
import { photoUrl } from "@/lib/cars";
import { getDb } from "@/lib/db";
import { type AdminListing, LISTING_STATUSES } from "@/lib/types";

async function load({ searchParams }: Pick<PageProps<"/admin/listings">, "searchParams">) {
  const { status: requested, page } = await searchParams;
  const db = getDb();
  const [groups, leads] = await Promise.all([
    db.privateListing.groupBy({ by: ["status"], _count: true }),
    db.lead.count({ where: { stage: "NEW" } }),
  ]);
  const counts: RequestCounts = { pending: 0, approved: 0, rejected: 0, leads };
  for (const group of groups) counts[group.status] = group._count;
  if (requested === "leads") return <LeadList data={await getLeads(readPage(page))} counts={counts} />;

  const status = LISTING_STATUSES.find((item) => item === requested) ?? "pending";
  const rows = await db.privateListing.findMany({
    where: { status },
    // Сначала те, кто дольше ждёт; в разобранных сначала последние решения.
    orderBy: status === "pending" ? { createdAt: "asc" } : { moderatedAt: "desc" },
    take: 100,
    include: {
      photos: { orderBy: { sortOrder: "asc" }, select: { id: true } },
      payments: {
        where: {
          OR: [
            { kind: "DEPOSIT", status: "PAID", expiresAt: { gt: new Date() } },
            { kind: "PLACEMENT", status: "PAID", gatewayTransactionId: { not: null } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, kind: true, expiresAt: true },
      },
    },
  });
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
      whatsapp: row.whatsapp,
      createdAt: row.createdAt.toISOString().slice(0, 10),
      photos: row.photos.map((photo) => photoUrl(photo.id)),
      published: row.publishedAt !== null,
      reservedUntil: row.payments.find((payment) => payment.kind === "DEPOSIT")?.expiresAt.toISOString().slice(0, 10) ?? null,
      receiptId: row.payments.find((payment) => payment.kind === "PLACEMENT")?.id ?? null,
    }),
  );
  return <Moderation status={status} counts={counts} listings={listings} />;
}

export default function Page({ searchParams }: PageProps<"/admin/listings">) {
  return <AdminPage load={() => load({ searchParams })} />;
}
