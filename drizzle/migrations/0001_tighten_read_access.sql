-- Complaints: full rows only for the reporter, the assignee and administrators
drop policy "Signed-in users can view complaints" on public.complaints;
create policy "Reporter, assignee and admins read complaints" on public.complaints for select to authenticated
  using (
    reporter_id = (select auth.uid())
    or assigned_to = (select auth.uid())
    or (select public.has_role((select auth.uid()), 'admin'))
  );

-- Child records follow the complaint's visibility (the sub-select runs with the caller's access)
drop policy "Signed-in users can view complaint photos" on public.complaint_images;
create policy "Complaint participants read photos" on public.complaint_images for select to authenticated
  using (complaint_id in (select c.id from public.complaints c));

drop policy "Signed-in users can view status history" on public.complaint_status_history;
create policy "Complaint participants read status history" on public.complaint_status_history for select to authenticated
  using (complaint_id in (select c.id from public.complaints c));

drop policy "Signed-in users can view assignments" on public.complaint_assignments;
create policy "Assigned employee and admins read assignments" on public.complaint_assignments for select to authenticated
  using (
    employee_id = (select auth.uid())
    or (select public.has_role((select auth.uid()), 'admin'))
  );

-- Profiles: own row, administrators, and the other party of a complaint you take part in
drop policy "Signed-in users can read profiles" on public.profiles;
create policy "Own profile, admins and complaint counterparts read profiles" on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (select public.has_role((select auth.uid()), 'admin'))
    or id in (select c.assigned_to from public.complaints c where c.assigned_to is not null)
    or id in (select c.reporter_id from public.complaints c)
  );

drop policy "Signed-in users can view earned badges" on public.user_badges;
create policy "Owner and admins read earned badges" on public.user_badges for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.has_role((select auth.uid()), 'admin'))
  );

-- Campus feed: a limited, shareable view of each complaint (no GPS, no identities, no notes)
create or replace function public.campus_feed(_limit integer default 12, _id uuid default null)
returns table (
  id uuid, code text, description text, location_category public.location_category, location_name text,
  floor text, room text, area_detail text, status public.complaint_status, waste_category text,
  due_at timestamptz, created_at timestamptz, resolved_at timestamptz, department text, photo_path text
)
language sql stable security definer set search_path = public as $$
  select c.id, c.code, c.description, c.location_category, c.location_name, c.floor, c.room, c.area_detail,
         c.status, c.waste_category, c.due_at, c.created_at, c.resolved_at, d.name,
         (select ci.path from public.complaint_images ci
           where ci.complaint_id = c.id and ci.kind = 'report' order by ci.created_at limit 1)
  from public.complaints c
  left join public.departments d on d.id = c.department_id
  where auth.uid() is not null and (_id is null or c.id = _id)
  order by c.created_at desc, c.id
  limit least(greatest(coalesce(_limit, 12), 1), 200)
$$;
revoke execute on function public.campus_feed(integer, uuid) from public, anon;
grant execute on function public.campus_feed(integer, uuid) to authenticated;

-- Top contributors: names and points only
create or replace function public.leaderboard()
returns table (full_name text, points integer, is_me boolean)
language sql stable security definer set search_path = public as $$
  select p.full_name, p.points, p.id = auth.uid()
  from public.profiles p
  where auth.uid() is not null and p.points > 0
  order by p.points desc, p.id
  limit 10
$$;
revoke execute on function public.leaderboard() from public, anon;
grant execute on function public.leaderboard() to authenticated;

-- Campus totals are counts only, so they may cover every complaint
create or replace function public.campus_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'total', (select count(*) from complaints),
    'pending', (select count(*) from complaints where status not in ('resolved', 'verified')),
    'resolved', (select count(*) from complaints where status in ('resolved', 'verified')),
    'overdue', (select count(*) from complaints where status not in ('resolved', 'verified') and due_at < now()),
    'avg_resolution_hours', (select round((avg(extract(epoch from (resolved_at - created_at))) / 3600)::numeric, 1) from complaints where resolved_at is not null),
    'by_status', coalesce((select jsonb_agg(jsonb_build_object('status', s.status, 'count', s.n)) from (select status, count(*) n from complaints group by status) s), '[]'::jsonb),
    'by_department', coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'total', x.total, 'pending', x.pending) order by x.total desc)
      from (select d.name, count(c.id) total, count(c.id) filter (where c.status not in ('resolved', 'verified')) pending
            from departments d left join complaints c on c.department_id = d.id group by d.name) x), '[]'::jsonb),
    'daily', (select jsonb_agg(jsonb_build_object('day', to_char(g.day, 'YYYY-MM-DD'),
        'reported', (select count(*) from complaints c where c.created_at::date = g.day::date),
        'resolved', (select count(*) from complaints c where c.resolved_at::date = g.day::date)) order by g.day)
      from generate_series(current_date - 13, current_date, interval '1 day') g(day))
  ) end
$$;
revoke execute on function public.campus_stats() from public, anon;
grant execute on function public.campus_stats() to authenticated;

-- Stored photos: uploader, administrators, complaint participants; report photos for feed viewers
create index if not exists complaint_images_path_idx on public.complaint_images (path);

create or replace function public.can_read_complaint_photo(_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(auth.uid(), 'admin')
    or exists (
      select 1 from public.complaint_images ci
      join public.complaints c on c.id = ci.complaint_id
      where ci.path = _name
        and (ci.kind = 'report' or c.reporter_id = auth.uid() or c.assigned_to = auth.uid())
    )
$$;
revoke execute on function public.can_read_complaint_photo(text) from public, anon;
grant execute on function public.can_read_complaint_photo(text) to authenticated;

drop policy "Signed-in users view complaint photos" on storage.objects;
create policy "Complaint photos: uploader, participants, feed report photos" on storage.objects for select to authenticated
  using (
    bucket_id = 'complaint-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.can_read_complaint_photo(name)
    )
  );