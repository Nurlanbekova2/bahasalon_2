import { Suspense } from "react";
import { Credit, CreditView } from "@/components/credit";
import { getCars } from "@/lib/cars";
import { pageMetadata } from "@/lib/metadata";
import { getBranches } from "@/lib/site";

export const metadata = pageMetadata("credit");

export default async function Page() {
  const [{ cars }, branches] = await Promise.all([getCars(), getBranches()]);
  return (
    <Suspense fallback={<CreditView cars={cars} branches={branches} />}>
      <Credit cars={cars} branches={branches} />
    </Suspense>
  );
}
