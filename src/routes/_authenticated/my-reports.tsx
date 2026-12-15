import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { FileText, PlusCircle } from "lucide-react";
import { EmptyState, PageHeader, PageLoading, RouteError } from "@/components/app/bits";
import { ComplaintCard } from "@/components/app/complaint-card";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { complaintsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/my-reports")({
  head: () => ({ meta: [{ title: "My reports — Clean Connect" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(complaintsQuery({ reporterId: context.user.id, limit: 100 })),
  pendingComponent: PageLoading,
  errorComponent: RouteError,
  notFoundComponent: () => <p>Not found.</p>,
  component: MyReportsPage,
});

function MyReportsPage() {
  const { user } = useMe();
  const { data } = useSuspenseQuery(complaintsQuery({ reporterId: user.id, limit: 100 }));
  return (
    <div>
      <PageHeader title="My reports" description="Track every issue you have reported.">
        <Button asChild>
          <Link to="/report">
            <PlusCircle />
            Report an issue
          </Link>
        </Button>
      </PageHeader>
      {data.length === 0 ? (
        <EmptyState icon={FileText} title="You have not reported anything yet" text="Report an issue and follow it here from submission to verification." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((c) => (
            <ComplaintCard key={c.id} complaint={c} />
          ))}
        </div>
      )}
    </div>
  );
}
