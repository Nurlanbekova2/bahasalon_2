import { BranchList } from "@/components/admin-manage";
import { AdminPage } from "@/components/admin-page";
import { getAllBranches } from "@/lib/admin";

export default function Page() {
  return <AdminPage load={async () => <BranchList branches={await getAllBranches()} />} />;
}
