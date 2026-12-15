// Pure rules shared by pages and tests. No data access here.
export type AppRole = "student" | "employee" | "admin";
export type ComplaintStatus = "submitted" | "assigned" | "in_progress" | "resolved" | "verified";
export type LocationCategory =
  | "department"
  | "hostel"
  | "playground"
  | "canteen"
  | "parking"
  | "garden"
  | "other";

const ROLE_RANK: Record<AppRole, number> = { student: 0, employee: 1, admin: 2 };

/** The role that decides which dashboard a person sees: admin, then employee, then student. */
export function primaryRole(roles: readonly AppRole[]): AppRole {
  return roles.reduce<AppRole>((best, r) => (ROLE_RANK[r] > ROLE_RANK[best] ? r : best), "student");
}

export const ROLE_LABEL: Record<AppRole, string> = {
  student: "Student",
  employee: "College employee",
  admin: "Administrator",
};

export function isClosed(status: ComplaintStatus): boolean {
  return status === "resolved" || status === "verified";
}

/** A complaint is overdue once its due time has passed and it is not yet resolved. */
export function isOverdue(
  complaint: { status: ComplaintStatus; due_at: string },
  now: Date = new Date(),
): boolean {
  return !isClosed(complaint.status) && new Date(complaint.due_at).getTime() < now.getTime();
}

export const STATUS_ORDER: readonly ComplaintStatus[] = [
  "submitted",
  "assigned",
  "in_progress",
  "resolved",
  "verified",
];

export const STATUS_META: Record<ComplaintStatus, { label: string; hint: string }> = {
  submitted: { label: "Submitted", hint: "Waiting to be assigned" },
  assigned: { label: "Assigned", hint: "Waiting for the employee to accept" },
  in_progress: { label: "In progress", hint: "Cleaning is under way" },
  resolved: { label: "Resolved", hint: "Waiting for administrator verification" },
  verified: { label: "Verified", hint: "Resolution confirmed" },
};

export type LocationField = "floor" | "room" | "area";

export const LOCATION_CATEGORIES: readonly {
  value: LocationCategory;
  label: string;
  placeLabel: string;
  fields: readonly LocationField[];
  roomLabel?: string;
  areaLabel?: string;
}[] = [
  {
    value: "department",
    label: "Department",
    placeLabel: "Department name",
    fields: ["floor", "room"],
    roomLabel: "Classroom / lab number",
  },
  {
    value: "hostel",
    label: "Hostel",
    placeLabel: "Hostel name",
    fields: ["floor", "room"],
    roomLabel: "Room number",
  },
  {
    value: "playground",
    label: "Playground",
    placeLabel: "Ground",
    fields: ["area"],
    areaLabel: "Specific area of the ground",
  },
  {
    value: "canteen",
    label: "Canteen",
    placeLabel: "Canteen",
    fields: ["area"],
    areaLabel: "Where in the canteen",
  },
  {
    value: "parking",
    label: "Parking Area",
    placeLabel: "Parking area",
    fields: ["area"],
    areaLabel: "Nearest landmark",
  },
  {
    value: "garden",
    label: "Garden",
    placeLabel: "Garden",
    fields: ["area"],
    areaLabel: "Specific spot",
  },
  {
    value: "other",
    label: "Other Campus Areas",
    placeLabel: "Place",
    fields: ["area"],
    areaLabel: "Nearest landmark",
  },
];

export function categoryLabel(category: LocationCategory): string {
  return LOCATION_CATEGORIES.find((c) => c.value === category)?.label ?? category;
}

export function formatLocation(c: {
  location_name: string;
  floor: string | null;
  room: string | null;
  area_detail: string | null;
}): string {
  return [c.location_name, c.floor && `Floor ${c.floor}`, c.room && `Room ${c.room}`, c.area_detail]
    .filter(Boolean)
    .join(" · ");
}
