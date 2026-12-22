import { Home } from "@/components/home";
import { getCars } from "@/lib/cars";
import { pageMetadata } from "@/lib/metadata";
import { citiesOf, getBranches } from "@/lib/site";

export const metadata = pageMetadata("home");

export default async function Page() {
  const [{ cars }, branches] = await Promise.all([getCars(), getBranches()]);
  return <Home cars={cars} cities={citiesOf(branches)} />;
}
