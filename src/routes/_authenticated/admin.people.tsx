import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, PageLoading, RouteError } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL, type AppRole } from "@/lib/domain";
import { departmentsQuery, peopleQuery, type Person } from "@/lib/queries";

const NONE = "__none__";

export const Route = createFileRoute("/_authenticated/admin/people")({
  head: () => ({ meta: [{ title: "People & roles — Clean Connect" }, { name: "robots", content: "noindex" }] }),
  beforeLoad: ({ context }) => {
    if (context.role !== "admin") throw redirect({ to: "/dashboard" });
  },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(peopleQuery("")),
      context.queryClient.ensureQueryData(departmentsQuery),
    ]),
  pendingComponent: PageLoading,
  errorComponent: RouteError,
  notFoundComponent: () => <p>Not found.</p>,
  component: PeoplePage,
});

function PeoplePage() {
  const [search, setSearch] = useState("");
  const { data: people = [] } = useQuery({ ...peopleQuery(search.trim()), placeholderData: keepPreviousData });
  const { data: departments } = useSuspenseQuery(departmentsQuery);
  const { user } = useMe();

  return (
    <div>
      <PageHeader title="People & roles" description="New accounts start as students. Promote college staff to employee and give them a department." />
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search by name" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>
      <section className="surface divide-y">
        {people.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">Nobody matches that search.</p>
        ) : (
          people.map((p) => <PersonRow key={`${p.id}-${p.role}-${p.department_id ?? ""}`} person={p} departments={departments} isSelf={p.id === user.id} />)
        )}
      </section>
    </div>
  );
}

function PersonRow({ person, departments, isSelf }: { person: Person; departments: { id: string; name: string }[]; isSelf: boolean }) {
  const queryClient = useQueryClient();
  const [role, setRole] = useState<AppRole>(person.role);
  const [department, setDepartment] = useState(person.department_id ?? NONE);
  const changed = role !== person.role || (role === "employee" && department !== (person.department_id ?? NONE));

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("set_user_role", {
        _user: person.id,
        _role: role,
        // The database accepts "no department"; the generated type only lists text.
        _department: (role === "employee" && department !== NONE ? department : null) as unknown as string,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success(`${person.full_name || "Account"} is now ${ROLE_LABEL[role].toLowerCase()}`);
      await queryClient.invalidateQueries({ queryKey: ["people"] });
      await queryClient.invalidateQueries({ queryKey: ["complaints", "performance"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_11rem_13rem_auto] md:items-center">
      <div className="min-w-0">
        <p className="truncate font-medium">
          {person.full_name || "Unnamed"} {isSelf ? <span className="text-muted-foreground">(you)</span> : null}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {person.student_id ? `ID ${person.student_id} · ` : ""}
          {person.points} points
        </p>
      </div>
      <Select value={role} onValueChange={(v) => setRole(v as AppRole)} disabled={isSelf}>
        <SelectTrigger aria-label={`Role for ${person.full_name || "this account"}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(["student", "employee", "admin"] as const).map((r) => (
            <SelectItem key={r} value={r}>
              {ROLE_LABEL[r]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {role === "employee" ? (
        <Select value={department} onValueChange={setDepartment}>
          <SelectTrigger aria-label={`Department for ${person.full_name || "this account"}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>No department</SelectItem>
            {departments.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <span className="hidden md:block" />
      )}
      <Button size="sm" disabled={!changed || isSelf || save.isPending} onClick={() => save.mutate()}>
        Save
      </Button>
    </div>
  );
}
