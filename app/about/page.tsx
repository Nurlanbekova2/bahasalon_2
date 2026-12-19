import { About } from "@/components/about";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("about");

export default function Page() {
  return <About />;
}
