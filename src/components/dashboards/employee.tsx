import { useSuspenseQuery } from "@tanstack/react-query";
import { AlarmClock, CheckCircle2, ClipboardCheck, Hammer, Inbox } from "lucide-react";
import { EmptyState, PageHeader, StatCard } from "@/components/app/bits";
import { ComplaintRow } from "@/components/app/complaint-card";
import { useMe } from "@/hooks/use-me";
import { isOverdue } from "@/lib/domain";
import { complaintsQuery } from "@/lib/queries";

export function EmployeeDashboard() {
  const { user, profile } = useMe();
  const { data: assigned } = useSuspenseQuery(complaintsQuery({ assignedTo: user.id, limit: 100 }));
  const toAccept = assigned.filter((c) => c.status === "assigned");
  const working = assigned.filter((c) => c.status === "in_progress");
  const done = assigned.filter((c) => c.status === "resolved" || c.status === "verified");
  const overdue = assigned.filter((c) => isOverdue(c)).length;

  const groups = [
    { title: "Waiting for you to accept", items: toAccept },
    { title: "In progress", items: working },
    { title: "Resolved by you", items: done },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${profile.full_name.split(" ")[0] || "there"}`}
        description={profile.department ? `${profile.department} · complaints assigned to you` : "Complaints assigned to you"}
      />
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Inbox} label="To accept" value={toAccept.length} tone="warning" />
        <StatCard icon={Hammer} label="In progress" value={working.length} />
        <StatCard icon={CheckCircle2} label="Resolved" value={done.length} tone="primary" />
        <StatCard icon={AlarmClock} label="Overdue" value={overdue} tone={overdue > 0 ? "danger" : "default"} />
      </section>
      {groups.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Nothing assigned to you"
          text="When an administrator assigns a complaint to you, it will appear here."
        />
      ) : (
        groups.map((g) => (
          <section key={g.title} className="surface p-5">
            <h2 className="mb-2 text-lg font-semibold">
              {g.title} <span className="text-muted-foreground">({g.items.length})</span>
            </h2>
            <div className="space-y-1">
              {g.items.map((c) => (
                <ComplaintRow key={c.id} complaint={c} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
