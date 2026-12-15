// All reads go through the signed-in browser client, so the database access rules apply.
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  primaryRole,
  type AppRole,
  type ComplaintStatus,
  type LocationCategory,
} from "@/lib/domain";

export const PHOTO_BUCKET = "complaint-images";

export interface ComplaintImage {
  id: string;
  kind: "report" | "before" | "after";
  path: string;
  url: string | null;
}

export interface Complaint {
  id: string;
  code: string;
  description: string;
  location_category: LocationCategory;
  location_name: string;
  floor: string | null;
  room: string | null;
  area_detail: string | null;
  latitude: number | null;
  longitude: number | null;
  status: ComplaintStatus;
  waste_category: string | null;
  due_at: string;
  created_at: string;
  resolved_at: string | null;
  reporter_id: string;
  assigned_to: string | null;
  resolution_note: string | null;
  department: { name: string } | null;
  reporter: { full_name: string } | null;
  assignee: { full_name: string } | null;
  images: ComplaintImage[];
  /** True for the campus-feed view: no GPS, people, notes or before/after photos. */
  limited: boolean;
}

const COMPLAINT_SELECT =
  "id, code, description, location_category, location_name, floor, room, area_detail, latitude, longitude, status, waste_category, due_at, created_at, resolved_at, reporter_id, assigned_to, resolution_note, department:departments(name), reporter:profiles!complaints_reporter_id_fkey(full_name), assignee:profiles!complaints_assigned_to_fkey(full_name), images:complaint_images(id, kind, path)";

async function withPhotoUrls(rows: Complaint[]): Promise<Complaint[]> {
  const paths = rows.flatMap((r) => r.images.map((i) => i.path));
  if (paths.length === 0) return rows;
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600);
  const urls = new Map<string, string>();
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return rows.map((r) => ({
    ...r,
    images: r.images.map((i) => ({ ...i, url: urls.get(i.path) ?? null })),
  }));
}

export type ComplaintView = "all" | "unassigned" | "active" | "review" | "overdue" | "closed";

interface ComplaintFilter {
  reporterId?: string;
  assignedTo?: string;
  view?: ComplaintView;
  limit: number;
}

async function fetchComplaints(filter: ComplaintFilter): Promise<Complaint[]> {
  let q = supabase.from("complaints").select(COMPLAINT_SELECT);
  if (filter.reporterId) q = q.eq("reporter_id", filter.reporterId);
  if (filter.assignedTo) q = q.eq("assigned_to", filter.assignedTo);
  switch (filter.view) {
    case "unassigned":
      q = q.eq("status", "submitted");
      break;
    case "active":
      q = q.in("status", ["assigned", "in_progress"]);
      break;
    case "review":
      q = q.eq("status", "resolved");
      break;
    case "closed":
      q = q.eq("status", "verified");
      break;
    case "overdue":
      q = q
        .in("status", ["submitted", "assigned", "in_progress"])
        .lt("due_at", new Date().toISOString());
      break;
    default:
      break;
  }
  const { data, error } = await q
    .order("created_at", { ascending: false })
    .order("id")
    .limit(filter.limit);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as Complaint[];
  return withPhotoUrls(rows.map((r) => ({ ...r, images: r.images ?? [], limited: false })));
}

/** The campus feed: every complaint, but only the details meant for the whole campus. */
async function fetchFeed(limit: number, id?: string): Promise<Complaint[]> {
  const { data, error } = await supabase.rpc(
    "campus_feed",
    id ? { _limit: 1, _id: id } : { _limit: limit },
  );
  if (error) throw new Error(error.message);
  return withPhotoUrls(
    (data ?? []).map((r) => ({
      id: r.id,
      code: r.code,
      description: r.description,
      location_category: r.location_category,
      location_name: r.location_name,
      floor: r.floor,
      room: r.room,
      area_detail: r.area_detail,
      latitude: null,
      longitude: null,
      status: r.status,
      waste_category: r.waste_category,
      due_at: r.due_at,
      created_at: r.created_at,
      resolved_at: r.resolved_at,
      reporter_id: "",
      assigned_to: null,
      resolution_note: null,
      department: r.department ? { name: r.department } : null,
      reporter: null,
      assignee: null,
      images: r.photo_path
        ? [{ id: r.id, kind: "report" as const, path: r.photo_path, url: null }]
        : [],
      limited: true,
    })),
  );
}

export const feedQuery = (limit: number) =>
  queryOptions({
    queryKey: ["complaints", "feed", limit],
    queryFn: () => fetchFeed(limit),
  });

export const complaintsQuery = (filter: ComplaintFilter) =>
  queryOptions({
    queryKey: ["complaints", "list", filter],
    queryFn: () => fetchComplaints(filter),
  });

export interface StatusEvent {
  id: string;
  status: ComplaintStatus;
  note: string | null;
  created_at: string;
}

export const complaintQuery = (id: string) =>
  queryOptions({
    queryKey: ["complaints", "detail", id],
    queryFn: async () => {
      const [complaint, history] = await Promise.all([
        supabase.from("complaints").select(COMPLAINT_SELECT).eq("id", id).maybeSingle(),
        supabase
          .from("complaint_status_history")
          .select("id, status, note, created_at")
          .eq("complaint_id", id)
          .order("created_at"),
      ]);
      if (complaint.error) throw new Error(complaint.error.message);
      if (!complaint.data) {
        // Not the reporter, the assignee or an administrator: show the campus-feed view.
        const [feedItem] = await fetchFeed(1, id);
        return feedItem ? { complaint: feedItem, history: [] as StatusEvent[] } : null;
      }
      const row = { ...(complaint.data as unknown as Complaint), limited: false };
      const [withUrls] = await withPhotoUrls([{ ...row, images: row.images ?? [] }]);
      return { complaint: withUrls ?? row, history: (history.data ?? []) as StatusEvent[] };
    },
  });

export interface Me {
  role: AppRole;
  profile: {
    full_name: string;
    student_id: string | null;
    points: number;
    department: string | null;
  };
}

export const meQuery = (userId: string) =>
  queryOptions({
    queryKey: ["me", userId],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Me> => {
      const [roles, profile] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", userId),
        supabase
          .from("profiles")
          .select("full_name, student_id, points, department:departments(name)")
          .eq("id", userId)
          .maybeSingle(),
      ]);
      if (roles.error) throw new Error(roles.error.message);
      const p = profile.data as unknown as {
        full_name: string;
        student_id: string | null;
        points: number;
        department: { name: string } | null;
      } | null;
      return {
        role: primaryRole((roles.data ?? []).map((r) => r.role)),
        profile: {
          full_name: p?.full_name ?? "",
          student_id: p?.student_id ?? null,
          points: p?.points ?? 0,
          department: p?.department?.name ?? null,
        },
      };
    },
  });

export interface CampusStats {
  total: number;
  pending: number;
  resolved: number;
  overdue: number;
  avg_resolution_hours: number | null;
  by_status: { status: ComplaintStatus; count: number }[];
  by_department: { name: string; total: number; pending: number }[];
  daily: { day: string; reported: number; resolved: number }[];
}

export const campusStatsQuery = queryOptions({
  queryKey: ["complaints", "campus-stats"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("campus_stats");
    if (error) throw new Error(error.message);
    return data as unknown as CampusStats;
  },
});

export const myStatsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["complaints", "my-stats", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_report_stats");
      if (error) throw new Error(error.message);
      return data as unknown as { total: number; pending: number; resolved: number };
    },
  });

export const performanceQuery = queryOptions({
  queryKey: ["complaints", "performance"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("employee_performance");
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

export const locationsQuery = queryOptions({
  queryKey: ["locations"],
  staleTime: 10 * 60_000,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("locations")
      .select("id, category, name")
      .order("name");
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

export const departmentsQuery = queryOptions({
  queryKey: ["departments"],
  staleTime: 10 * 60_000,
  queryFn: async () => {
    const { data, error } = await supabase.from("departments").select("id, name").order("name");
    if (error) throw new Error(error.message);
    return data ?? [];
  },
});

export interface Person {
  id: string;
  full_name: string;
  student_id: string | null;
  department_id: string | null;
  points: number;
  role: AppRole;
}

/** Administrators only: other people's roles are hidden from everyone else. */
export const peopleQuery = (search: string) =>
  queryOptions({
    queryKey: ["people", search],
    queryFn: async (): Promise<Person[]> => {
      let q = supabase
        .from("profiles")
        .select("id, full_name, student_id, department_id, points")
        .order("full_name")
        .order("id")
        .limit(200);
      if (search) q = q.ilike("full_name", `%${search.replace(/[%_]/g, "")}%`);
      const { data: profiles, error } = await q;
      if (error) throw new Error(error.message);
      const ids = (profiles ?? []).map((p) => p.id);
      if (ids.length === 0) return [];
      const { data: roles, error: roleError } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("user_id", ids);
      if (roleError) throw new Error(roleError.message);
      return (profiles ?? []).map((p) => ({
        ...p,
        role: primaryRole((roles ?? []).filter((r) => r.user_id === p.id).map((r) => r.role)),
      }));
    },
  });

export const employeesQuery = queryOptions({
  queryKey: ["people", "employees"],
  queryFn: async () => {
    const { data: roles, error } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "employee");
    if (error) throw new Error(error.message);
    const ids = (roles ?? []).map((r) => r.user_id);
    if (ids.length === 0) return [];
    const { data, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, department:departments(name)")
      .in("id", ids)
      .order("full_name");
    if (profileError) throw new Error(profileError.message);
    return (data ?? []) as unknown as {
      id: string;
      full_name: string;
      department: { name: string } | null;
    }[];
  },
});

export const rewardsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["rewards", userId],
    queryFn: async () => {
      const [badges, earned, activities, leaders] = await Promise.all([
        supabase
          .from("badges")
          .select("id, name, description, icon, points_required")
          .order("points_required"),
        supabase.from("user_badges").select("badge_id, earned_at").eq("user_id", userId),
        supabase
          .from("student_activities")
          .select("id, kind, points, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(15),
        supabase.rpc("leaderboard"),
      ]);
      const failed = badges.error ?? earned.error ?? activities.error ?? leaders.error;
      if (failed) throw new Error(failed.message);
      return {
        badges: badges.data ?? [],
        earned: earned.data ?? [],
        activities: activities.data ?? [],
        leaders: leaders.data ?? [],
      };
    },
  });
