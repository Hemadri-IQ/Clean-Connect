import { describe, expect, it } from "vitest";
import { isOverdue, LOCATION_CATEGORIES, primaryRole } from "@/lib/domain";

describe("primaryRole", () => {
  it("gives new accounts the student dashboard", () => {
    expect(primaryRole([])).toBe("student");
    expect(primaryRole(["student"])).toBe("student");
  });
  it("prefers administrator over employee over student", () => {
    expect(primaryRole(["student", "employee"])).toBe("employee");
    expect(primaryRole(["employee", "admin", "student"])).toBe("admin");
  });
});

describe("isOverdue", () => {
  const now = new Date("2026-12-15T12:00:00Z");
  it("flags open complaints past their due time", () => {
    expect(isOverdue({ status: "assigned", due_at: "2026-12-15T11:00:00Z" }, now)).toBe(true);
    expect(isOverdue({ status: "submitted", due_at: "2026-12-15T13:00:00Z" }, now)).toBe(false);
  });
  it("never flags resolved or verified complaints", () => {
    expect(isOverdue({ status: "resolved", due_at: "2026-12-01T00:00:00Z" }, now)).toBe(false);
    expect(isOverdue({ status: "verified", due_at: "2026-12-01T00:00:00Z" }, now)).toBe(false);
  });
});

describe("report form location fields", () => {
  const fields = (v: string) => LOCATION_CATEGORIES.find((c) => c.value === v)?.fields;
  it("asks for floor and room for departments and hostels", () => {
    expect(fields("department")).toEqual(["floor", "room"]);
    expect(fields("hostel")).toEqual(["floor", "room"]);
  });
  it("asks for a specific area for playgrounds", () => {
    expect(fields("playground")).toEqual(["area"]);
  });
});
