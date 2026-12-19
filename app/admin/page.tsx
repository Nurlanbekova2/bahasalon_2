import { Dashboard } from "@/components/admin-dashboard";
import { AdminPage } from "@/components/admin-page";
import { getDashboard } from "@/lib/admin";

export default function Page() {
  return <AdminPage load={async () => <Dashboard data={await getDashboard()} />} />;
}
