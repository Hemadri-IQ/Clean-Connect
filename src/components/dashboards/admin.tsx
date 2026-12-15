import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { AlarmClock, CheckCircle2, ClipboardList, Hourglass, Timer } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { PageHeader, StatCard } from "@/components/app/bits";
import { ComplaintRow } from "@/components/app/complaint-card";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { campusStatsQuery, complaintsQuery, performanceQuery } from "@/lib/queries";

const trendConfig = {
  reported: { label: "Reported", color: "var(--chart-3)" },
  resolved: { label: "Resolved", color: "var(--chart-1)" },
} satisfies ChartConfig;

const departmentConfig = {
  pending: { label: "Pending", color: "var(--chart-4)" },
  closed: { label: "Resolved", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function AdminDashboard() {
  const { data: stats } = useSuspenseQuery(campusStatsQuery);
  const { data: recent } = useSuspenseQuery(complaintsQuery({ limit: 6 }));
  const { data: performance } = useSuspenseQuery(performanceQuery);
  const trend = stats.daily.map((d) => ({ ...d, label: format(parseISO(d.day), "d MMM") }));
  const departments = stats.by_department.map((d) => ({
    name: d.name,
    pending: d.pending,
    closed: d.total - d.pending,
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Campus overview" description="Every complaint, every department, in one place.">
        <Button asChild>
          <Link to="/admin/complaints">Manage complaints</Link>
        </Button>
      </PageHeader>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        <StatCard icon={ClipboardList} label="Total complaints" value={stats.total} />
        <StatCard icon={Hourglass} label="Pending" value={stats.pending} tone="warning" />
        <StatCard icon={CheckCircle2} label="Resolved" value={stats.resolved} tone="primary" />
        <StatCard icon={AlarmClock} label="Overdue" value={stats.overdue} tone={stats.overdue > 0 ? "danger" : "default"} />
        <StatCard
          icon={Timer}
          label="Avg. resolution time"
          value={stats.avg_resolution_hours === null ? "—" : `${stats.avg_resolution_hours}h`}
          hint={stats.avg_resolution_hours === null ? "No resolved complaints yet" : "From report to resolved"}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="surface p-5">
          <h2 className="text-lg font-semibold">Last 14 days</h2>
          <p className="text-sm text-muted-foreground">Complaints reported and resolved per day</p>
          <ChartContainer config={trendConfig} className="mt-4 h-64 w-full">
            <AreaChart data={trend} margin={{ left: 0, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
              <YAxis allowDecimals={false} width={28} tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area dataKey="reported" type="monotone" stroke="var(--color-reported)" fill="var(--color-reported)" fillOpacity={0.12} strokeWidth={2} />
              <Area dataKey="resolved" type="monotone" stroke="var(--color-resolved)" fill="var(--color-resolved)" fillOpacity={0.18} strokeWidth={2} />
            </AreaChart>
          </ChartContainer>
        </section>

        <section className="surface p-5">
          <h2 className="text-lg font-semibold">Department-wise complaints</h2>
          <p className="text-sm text-muted-foreground">Pending and resolved by responsible department</p>
          <ChartContainer config={departmentConfig} className="mt-4 h-64 w-full">
            <BarChart data={departments} layout="vertical" margin={{ left: 8, right: 8 }}>
              <CartesianGrid horizontal={false} />
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" width={130} tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="closed" stackId="a" fill="var(--color-closed)" radius={[4, 0, 0, 4]} />
              <Bar dataKey="pending" stackId="a" fill="var(--color-pending)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ChartContainer>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="surface p-5">
          <h2 className="mb-2 text-lg font-semibold">Recent complaint activity</h2>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No complaints have been reported yet.</p>
          ) : (
            <div className="space-y-1">
              {recent.map((c) => (
                <ComplaintRow key={c.id} complaint={c} />
              ))}
            </div>
          )}
        </section>

        <section className="surface min-w-0 p-5">
          <h2 className="mb-2 text-lg font-semibold">Employee performance</h2>
          {performance.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No employees yet. Give someone the employee role under{" "}
              <Link to="/admin/people" className="font-semibold text-primary hover:underline">
                People &amp; roles
              </Link>
              .
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead className="text-right">Assigned</TableHead>
                    <TableHead className="text-right">Open</TableHead>
                    <TableHead className="text-right">Resolved</TableHead>
                    <TableHead className="text-right">Overdue</TableHead>
                    <TableHead className="text-right">Avg. time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {performance.map((p) => (
                    <TableRow key={p.employee_id}>
                      <TableCell>
                        <p className="font-medium">{p.full_name || "Unnamed"}</p>
                        <p className="text-xs text-muted-foreground">{p.department ?? "No department"}</p>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{p.assigned}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.open}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.resolved}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.overdue}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.avg_hours === null ? "—" : `${p.avg_hours}h`}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
