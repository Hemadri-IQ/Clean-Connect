import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react";
import { EmptyState, PageHeader, PageLoading, RouteError } from "@/components/app/bits";
import { ComplaintRow } from "@/components/app/complaint-card";
import { complaintsQuery, type ComplaintView } from "@/lib/queries";
import { cn } from "@/lib/utils";

const VIEWS: readonly { value: ComplaintView; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unassigned", label: "Needs assignment" },
  { value: "active", label: "With employees" },
  { value: "review", label: "Awaiting verification" },
  { value: "overdue", label: "Overdue" },
  { value: "closed", label: "Verified" },
];

function toView(value: unknown): ComplaintView {
  return VIEWS.find((v) => v.value === value)?.value ?? "all";
}

export const Route = createFileRoute("/_authenticated/admin/complaints")({
  head: () => ({ meta: [{ title: "Complaints — Clean Connect" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>): { view?: string } => {
    const v = s["view"];
    return typeof v === "string" ? { view: v } : {};
  },
  loaderDeps: ({ search }) => ({ view: toView(search.view) }),
  beforeLoad: ({ context }) => {
    if (context.role !== "admin") throw redirect({ to: "/dashboard" });
  },
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(complaintsQuery({ view: deps.view, limit: 200 })),
  pendingComponent: PageLoading,
  errorComponent: RouteError,
  notFoundComponent: () => <p>Not found.</p>,
  component: AdminComplaintsPage,
});

function AdminComplaintsPage() {
  const view = toView(Route.useSearch().view);
  const { data } = useSuspenseQuery(complaintsQuery({ view, limit: 200 }));
  return (
    <div>
      <PageHeader title="Complaints" description="Open a complaint to assign it, or to verify a resolution." />
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Filter complaints">
        {VIEWS.map((v) => (
          <Link
            key={v.value}
            to="/admin/complaints"
            search={v.value === "all" ? {} : { view: v.value }}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              v.value === view ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
            )}
          >
            {v.label}
          </Link>
        ))}
      </nav>
      {data.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Nothing here" text="No complaints match this filter right now." />
      ) : (
        <section className="surface p-3">
          <div className="space-y-1">
            {data.map((c) => (
              <ComplaintRow key={c.id} complaint={c} />
            ))}
          </div>
          {data.length === 200 ? (
            <p className="p-3 text-center text-xs text-muted-foreground">Showing the 200 most recent. Use a filter to narrow the list.</p>
          ) : null}
        </section>
      )}
    </div>
  );
}
