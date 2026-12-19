import { CarList } from "@/components/admin-cars";
import { AdminPage } from "@/components/admin-page";
import { getStock, readPage } from "@/lib/admin";

export default function Page({ searchParams }: PageProps<"/admin/cars">) {
  return <AdminPage load={async () => <CarList data={await getStock(readPage((await searchParams).page))} />} />;
}
