import { CarEditor } from "@/components/admin-cars";
import { AdminPage } from "@/components/admin-page";
import { getAllBranches, getStockCar } from "@/lib/admin";

/** Без id: новый автомобиль. */
export default function Page({ searchParams }: PageProps<"/admin/cars/edit">) {
  return (
    <AdminPage
      load={async () => {
        const { id } = await searchParams;
        const [car, branches] = await Promise.all([id ? getStockCar(String(id)) : null, getAllBranches()]);
        return <CarEditor car={id ? (car ?? undefined) : null} branches={branches.map(({ id, nameRu }) => ({ id, nameRu }))} />;
      }}
    />
  );
}
