import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Award, Lock, ShieldCheck, Sprout, Trophy, type LucideIcon } from "lucide-react";
import { PageHeader, PageLoading, RouteError } from "@/components/app/bits";
import { useMe } from "@/hooks/use-me";
import { rewardsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

const BADGE_ICON: Record<string, LucideIcon> = {
  sprout: Sprout,
  "shield-check": ShieldCheck,
  award: Award,
  trophy: Trophy,
};

const ACTIVITY_LABEL: Record<string, string> = {
  report_submitted: "Reported an issue",
  report_verified: "Your report was resolved and verified",
};

export const Route = createFileRoute("/_authenticated/rewards")({
  head: () => ({ meta: [{ title: "Points & badges — Clean Connect" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(rewardsQuery(context.user.id)),
  pendingComponent: PageLoading,
  errorComponent: RouteError,
  notFoundComponent: () => <p>Not found.</p>,
  component: RewardsPage,
});

function RewardsPage() {
  const { user, profile } = useMe();
  const { data } = useSuspenseQuery(rewardsQuery(user.id));
  const earned = new Set(data.earned.map((e) => e.badge_id));
  const next = data.badges.find((b) => !earned.has(b.id));

  return (
    <div className="space-y-6">
      <PageHeader title="Points & badges" description="Recognition for keeping the campus clean." />
      <section className="surface grid gap-6 p-6 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
        <div>
          <p className="text-sm text-muted-foreground">Your activity points</p>
          <p className="font-display text-6xl font-bold tabular-nums text-primary">{profile.points}</p>
        </div>
        {next ? (
          <div>
            <p className="text-sm font-medium">
              {Math.max(0, next.points_required - profile.points)} points to “{next.name}”
            </p>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-700"
                style={{ width: `${Math.min(100, (profile.points / next.points_required) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              10 points for each report, 20 more when it is resolved and verified.
            </p>
          </div>
        ) : (
          <p className="text-sm font-medium">You have earned every badge. Thank you for leading the way.</p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Badges</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.badges.map((b) => {
            const has = earned.has(b.id);
            const Icon = BADGE_ICON[b.icon] ?? Award;
            return (
              <div key={b.id} className={cn("surface p-5", !has && "opacity-70")}>
                <span
                  className={cn(
                    "flex size-12 items-center justify-center rounded-full",
                    has ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {has ? <Icon className="size-5" /> : <Lock className="size-5" />}
                </span>
                <h3 className="mt-3 font-semibold">{b.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{b.description}</p>
                <p className="mt-3 text-xs font-semibold text-primary">
                  {has ? "Earned" : `${b.points_required} points`}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="surface p-5">
          <h2 className="mb-3 text-lg font-semibold">Your activity</h2>
          {data.activities.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No activity yet. Your first report earns 10 points.</p>
          ) : (
            <ul className="divide-y">
              {data.activities.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{ACTIVITY_LABEL[a.kind] ?? a.kind}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-primary">+{a.points}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="surface p-5">
          <h2 className="mb-3 text-lg font-semibold">Top contributors</h2>
          {data.leaders.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">Nobody has earned points yet. Be the first.</p>
          ) : (
            <ol className="divide-y">
              {data.leaders.map((l, i) => (
                <li key={l.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
                  <span className="flex size-7 items-center justify-center rounded-full bg-muted text-xs font-bold tabular-nums">
                    {i + 1}
                  </span>
                  <span className={cn("truncate", l.id === user.id && "font-semibold text-primary")}>
                    {l.full_name || "Unnamed"} {l.id === user.id ? "(you)" : ""}
                  </span>
                  <span className="font-semibold tabular-nums">{l.points}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
