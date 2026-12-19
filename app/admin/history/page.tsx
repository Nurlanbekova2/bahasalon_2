import { HistoryList } from "@/components/admin-history";
import { AdminPage } from "@/components/admin-page";
import { getHistory, readPage } from "@/lib/admin";

export default function Page({ searchParams }: PageProps<"/admin/history">) {
  return <AdminPage load={async () => <HistoryList data={await getHistory(readPage((await searchParams).page))} />} />;
}
