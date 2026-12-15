import { Suspense } from "react";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/app/app-shell";
import { PageLoading } from "@/components/app/bits";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/queries";

// Client-only: the session lives in the browser, so the gate cannot run on the server.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const me = await context.queryClient.ensureQueryData(meQuery(data.user.id));
    return {
      user: { id: data.user.id, email: data.user.email ?? "" },
      role: me.role,
      profile: me.profile,
    };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  return (
    <AppShell>
      <Suspense fallback={<PageLoading />}>
        <Outlet />
      </Suspense>
    </AppShell>
  );
}
