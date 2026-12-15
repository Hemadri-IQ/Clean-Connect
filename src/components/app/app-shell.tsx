import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Award,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Newspaper,
  PlusCircle,
  Users,
  FileText,
} from "lucide-react";
import { BrandMark } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL, type AppRole } from "@/lib/domain";

const NAV = {
  student: [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/report", label: "Report an issue", icon: PlusCircle },
    { to: "/feed", label: "Campus feed", icon: Newspaper },
    { to: "/my-reports", label: "My reports", icon: FileText },
    { to: "/rewards", label: "Points & badges", icon: Award },
  ],
  employee: [
    { to: "/dashboard", label: "My assignments", icon: LayoutDashboard },
    { to: "/feed", label: "Campus feed", icon: Newspaper },
  ],
  admin: [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/admin/complaints", label: "Complaints", icon: ClipboardList },
    { to: "/admin/people", label: "People & roles", icon: Users },
    { to: "/feed", label: "Campus feed", icon: Newspaper },
  ],
} as const satisfies Record<AppRole, readonly unknown[]>;

export function AppShell({ children }: { children: ReactNode }) {
  const { role, profile, user } = useMe();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const name = profile.full_name || user.email;

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="px-4 py-5">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <BrandMark />
            <span className="font-display text-sm font-bold tracking-[0.14em] text-sidebar-accent-foreground">
              CLEAN CONNECT
            </span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{ROLE_LABEL[role]}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV[role].map((item) => (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.to || pathname.startsWith(`${item.to}/`)}
                      className="h-10 data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground"
                    >
                      <Link to={item.to}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border p-3">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold uppercase text-sidebar-accent-foreground">
              {name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-sidebar-accent-foreground">{name}</p>
              <p className="truncate text-xs text-sidebar-foreground/70">{user.email}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={signOut}
              aria-label="Sign out"
              className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <LogOut />
            </Button>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0 bg-background">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <SidebarTrigger aria-label="Toggle menu" />
          {role === "student" ? (
            <Button asChild size="sm">
              <Link to="/report">
                <PlusCircle />
                Report an issue
              </Link>
            </Button>
          ) : (
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
              {ROLE_LABEL[role]}
            </span>
          )}
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
