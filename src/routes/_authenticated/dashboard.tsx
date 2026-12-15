import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboard } from "@/components/dashboards/admin";
import { EmployeeDashboard } from "@/components/dashboards/employee";
import { StudentDashboard } from "@/components/dashboards/student";
import { PageLoading } from "@/components/app/bits";
import { useMe } from "@/hooks/use-me";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Clean Connect" }, { name: "robots", content: "noindex" }] }),
  pendingComponent: PageLoading,
  component: DashboardPage,
});

function DashboardPage() {
  const { role } = useMe();
  if (role === "admin") return <AdminDashboard />;
  if (role === "employee") return <EmployeeDashboard />;
  return <StudentDashboard />;
}
