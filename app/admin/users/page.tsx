import { AdminPage } from "@/components/admin-page";
import { UserList } from "@/components/admin-users";
import { getUsers, readPage } from "@/lib/admin";

export default function Page({ searchParams }: PageProps<"/admin/users">) {
  return (
    <AdminPage
      load={async () => {
        const { q, page } = await searchParams;
        const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
        return <UserList data={await getUsers(readPage(page), query)} query={query} />;
      }}
    />
  );
}
