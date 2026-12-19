import { TradeIn } from "@/components/trade-in";
import { getCars } from "@/lib/cars";
import { pageMetadata } from "@/lib/metadata";
import { getBranches } from "@/lib/site";

export const metadata = pageMetadata("tradeIn");

export default async function Page() {
  const [{ cars }, branches] = await Promise.all([getCars(), getBranches()]);
  return <TradeIn cars={cars} branches={branches} />;
}
