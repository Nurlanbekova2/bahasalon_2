import { BranchList, LeadList } from "@/components/admin-manage";
import { AdminPage } from "@/components/admin-page";
import { getAllBranches, getLeads, readPage } from "@/lib/admin";

export default function Page({ searchParams }: PageProps<"/admin/manage">) {
  return (
    <AdminPage
      load={async () => {
        const { tab, page } = await searchParams;
        if (tab === "branches") return <BranchList branches={await getAllBranches()} />;
        return <LeadList data={await getLeads(readPage(page))} />;
      }}
    />
  );
}
