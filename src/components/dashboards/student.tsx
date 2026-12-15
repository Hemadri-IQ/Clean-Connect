import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Award, CheckCircle2, ClipboardList, Hourglass, PlusCircle, Sprout } from "lucide-react";
import { EmptyState, StatCard } from "@/components/app/bits";
import { ComplaintRow } from "@/components/app/complaint-card";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { campusStatsQuery, complaintsQuery, myStatsQuery } from "@/lib/queries";

export function StudentDashboard() {
  const { user, profile } = useMe();
  const { data: mine } = useSuspenseQuery(myStatsQuery(user.id));
  const { data: campus } = useSuspenseQuery(campusStatsQuery);
  const { data: recent } = useSuspenseQuery(complaintsQuery({ reporterId: user.id, limit: 4 }));
  const firstName = profile.full_name.split(" ")[0] || "there";
  const resolvedShare = campus.total > 0 ? Math.round((campus.resolved / campus.total) * 100) : 0;
  const busiest = Math.max(1, ...campus.by_department.map((d) => d.total));

  return (
    <div className="space-y-6">
      <section className="rise relative overflow-hidden rounded-2xl bg-ink p-6 text-ink-foreground sm:p-8">
        <div className="absolute -right-16 -top-24 size-72 rounded-full bg-primary/40 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-ink-foreground/70">Welcome back</p>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Hello, {firstName}</h1>
            <p className="mt-2 max-w-md text-sm text-ink-foreground/75">
              Spotted waste that nobody has noticed? Report it in under a minute and follow it until it is cleaned.
            </p>
          </div>
          <Button asChild size="lg" className="h-14 shrink-0 px-7 text-base font-bold tracking-wide shadow-lift">
            <Link to="/report">
              <PlusCircle className="size-5!" />
              REPORT AN ISSUE
            </Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Your reports">
        <StatCard icon={ClipboardList} label="Complaints submitted" value={mine.total} />
        <StatCard icon={Hourglass} label="Pending" value={mine.pending} tone="warning" />
        <StatCard icon={CheckCircle2} label="Resolved" value={mine.resolved} tone="primary" />
        <StatCard icon={Award} label="Activity points" value={profile.points} tone="primary" hint="10 per report, 20 more when verified" />
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="surface p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Recent reports</h2>
            <Link to="/my-reports" className="text-sm font-semibold text-primary hover:underline">
              View all
            </Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState icon={Sprout} title="No reports yet" text="Your reports will appear here as soon as you submit the first one.">
              <Button asChild>
                <Link to="/report">Report an issue</Link>
              </Button>
            </EmptyState>
          ) : (
            <div className="space-y-1">
              {recent.map((c) => (
                <ComplaintRow key={c.id} complaint={c} />
              ))}
            </div>
          )}
        </section>

        <section className="surface p-5">
          <h2 className="text-lg font-semibold">Campus cleanliness</h2>
          <p className="text-sm text-muted-foreground">Live figures across all of BIET</p>
          <div className="mt-5">
            <div className="flex items-end justify-between">
              <span className="font-display text-4xl font-bold tabular-nums">{resolvedShare}%</span>
              <span className="text-sm text-muted-foreground">
                {campus.resolved} of {campus.total} resolved
              </span>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${resolvedShare}%` }} />
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-muted p-3">
              <dt className="text-muted-foreground">Open now</dt>
              <dd className="font-display text-xl font-bold tabular-nums">{campus.pending}</dd>
            </div>
            <div className="rounded-lg bg-muted p-3">
              <dt className="text-muted-foreground">Overdue</dt>
              <dd className="font-display text-xl font-bold tabular-nums">{campus.overdue}</dd>
            </div>
          </dl>
          <h3 className="mt-6 text-sm font-semibold">Reports by responsible department</h3>
          <ul className="mt-3 space-y-2.5">
            {campus.by_department.map((d) => (
              <li key={d.name} className="text-sm">
                <div className="flex justify-between gap-3">
                  <span className="truncate">{d.name}</span>
                  <span className="tabular-nums text-muted-foreground">{d.total}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-chart-2" style={{ width: `${(d.total / busiest) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
