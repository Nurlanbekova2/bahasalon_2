import { Home } from "@/components/home";
import { getCars } from "@/lib/cars";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("home");

export default async function Page() {
  const { cars } = await getCars();
  return <Home cars={cars} />;
}
