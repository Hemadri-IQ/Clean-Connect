<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (Clean Connect)

- Roles live only in `user_roles`; the role shown in the app comes from `primaryRole` in `src/lib/domain.ts`. Why: one place decides which dashboard a person gets.
- Complaint status changes go only through the database actions (`assign_complaint`, `accept_complaint`, `resolve_complaint`, `verify_complaint`, `set_user_role`); the app has no direct update access to `complaints`. Why: transitions and permissions are enforced in one place.
- Points and badges are written only by database functions, never from app code. Why: users must not be able to award themselves.
- `complaints.waste_category` stays empty until a real model writes it; the UI shows "not connected yet". Why: no made-up AI results.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate) and read data with the browser client through `src/lib/queries.ts`. Why: access rules are enforced by the database for the signed-in user.
- Photos are in the private `complaint-images` bucket under `<user id>/...` and shown through signed links. Why: campus photos are not public.
- Pure rules (roles, overdue, location fields) stay in `src/lib/domain.ts` with tests in `src/test/domain.test.ts`.
- Full complaint rows, their photos records and history are readable only by the reporter, the assignee and admins; everyone else reads complaints through the `campus_feed` database function (`feedQuery`), which omits GPS, people and notes. Why: sign-up is open, so the feed must not expose private details.
- Other people's names and points are read only through `leaderboard()`; `profiles` is not community-readable. Why: student IDs must stay private.
