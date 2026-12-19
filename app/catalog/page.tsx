import { Suspense } from "react";
import { Catalog, CatalogView } from "@/components/catalog";
import { getCars } from "@/lib/cars";
import { pageMetadata } from "@/lib/metadata";
import { getBranches } from "@/lib/site";

export const metadata = pageMetadata("catalog");

export default async function Page() {
  const [list, branches] = await Promise.all([getCars(), getBranches()]);
  return (
    <Suspense fallback={<CatalogView list={list} branches={branches} />}>
      <Catalog list={list} branches={branches} />
    </Suspense>
  );
}
