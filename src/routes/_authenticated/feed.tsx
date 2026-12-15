import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Newspaper } from "lucide-react";
import { EmptyState, PageHeader, PageLoading, RouteError } from "@/components/app/bits";
import { ComplaintCard } from "@/components/app/complaint-card";
import { Button } from "@/components/ui/button";
import { complaintsQuery } from "@/lib/queries";

const PAGE = 12;

export const Route = createFileRoute("/_authenticated/feed")({
  head: () => ({ meta: [{ title: "Campus feed — Clean Connect" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(complaintsQuery({ limit: PAGE })),
  pendingComponent: PageLoading,
  errorComponent: RouteError,
  notFoundComponent: () => <p>Not found.</p>,
  component: FeedPage,
});

function FeedPage() {
  const [limit, setLimit] = useState(PAGE);
  const { data = [], isFetching } = useQuery({ ...complaintsQuery({ limit }), placeholderData: keepPreviousData });

  return (
    <div>
      <PageHeader title="Campus feed" description="Cleanliness issues reported across the campus, newest first." />
      {data.length === 0 ? (
        <EmptyState icon={Newspaper} title="No reports yet" text="Reported issues will show up here for everyone on campus to follow." />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {data.map((c) => (
              <ComplaintCard key={c.id} complaint={c} />
            ))}
          </div>
          {data.length >= limit ? (
            <div className="mt-8 flex justify-center">
              <Button variant="outline" disabled={isFetching} onClick={() => setLimit((l) => l + PAGE)}>
                {isFetching ? "Loading…" : "Show more"}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
