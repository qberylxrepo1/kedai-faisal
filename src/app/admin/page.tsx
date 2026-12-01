import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();
  return (
    <AdminDashboardClient
      initialAuthenticated={Boolean(session)}
      initialUsername={session?.username}
    />
  );
}
