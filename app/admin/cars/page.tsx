import { CarList } from "@/components/admin-cars";
import { AdminPage } from "@/components/admin-page";
import { getSiteListings, getStock, readPage } from "@/lib/admin";

/** Здесь всё, что видит покупатель в каталоге: машины салона и опубликованные объявления частных продавцов. */
export default function Page({ searchParams }: PageProps<"/admin/cars">) {
  return (
    <AdminPage
      load={async () => {
        const [data, listings] = await Promise.all([getStock(readPage((await searchParams).page)), getSiteListings()]);
        return <CarList data={data} listings={listings} />;
      }}
    />
  );
}
