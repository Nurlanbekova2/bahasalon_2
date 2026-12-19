import { Branches } from "@/components/branches";
import { JsonLd } from "@/components/json-ld";
import { getCars } from "@/lib/cars";
import { pageMetadata } from "@/lib/metadata";
import { getBranches } from "@/lib/site";

export const metadata = pageMetadata("branches");

export default async function Page() {
  const [{ cars }, branches] = await Promise.all([getCars(), getBranches()]);
  const dealers = branches.filter((branch) => branch.id).map((branch) => ({
    "@type": "AutoDealer",
    name: branch.name?.ru ?? branch.city,
    telephone: branch.phone,
    address: { "@type": "PostalAddress", addressCountry: "KG", addressLocality: branch.city, streetAddress: branch.address?.ru },
  }));
  return (
    <>
      {dealers.length > 0 && <JsonLd data={{ "@graph": dealers }} />}
      <Branches branches={branches} cars={cars} />
    </>
  );
}
