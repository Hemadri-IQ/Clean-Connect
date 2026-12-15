import { useRouteContext } from "@tanstack/react-router";

/** The signed-in person, their role and profile, loaded by the signed-in layout. */
export function useMe() {
  const { user, role, profile } = useRouteContext({ from: "/_authenticated" });
  return { user, role, profile };
}
