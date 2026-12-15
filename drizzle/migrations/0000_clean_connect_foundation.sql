create type public.app_role as enum ('student', 'employee', 'admin');
create type public.complaint_status as enum ('submitted', 'assigned', 'in_progress', 'resolved', 'verified');
create type public.location_category as enum ('department', 'hostel', 'playground', 'canteen', 'parking', 'garden', 'other');
create type public.image_kind as enum ('report', 'before', 'after');

-- Departments (responsible teams)
create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  handles public.location_category[] not null default '{}',
  created_at timestamptz not null default now()
);
grant select on public.departments to authenticated;
grant all on public.departments to service_role;
alter table public.departments enable row level security;
create policy "Signed-in users can read departments" on public.departments for select to authenticated using (true);

-- Campus places used by the report form
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  category public.location_category not null,
  name text not null,
  unique (category, name)
);
grant select on public.locations to authenticated;
grant all on public.locations to service_role;
alter table public.locations enable row level security;
create policy "Signed-in users can read locations" on public.locations for select to authenticated using (true);

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  student_id text,
  department_id uuid references public.departments(id) on delete set null,
  points integer not null default 0,
  created_at timestamptz not null default now()
);
create index profiles_department_id_idx on public.profiles (department_id);
grant select on public.profiles to authenticated;
grant update (full_name, student_id) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Signed-in users can read profiles" on public.profiles for select to authenticated using (true);
create policy "Users update their own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own roles, admins read all" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- Roles pre-approved by email (system only)
create table public.role_invites (
  email text primary key,
  role public.app_role not null,
  department_id uuid references public.departments(id) on delete set null,
  created_at timestamptz not null default now()
);
create index role_invites_department_id_idx on public.role_invites (department_id);
grant all on public.role_invites to service_role;
alter table public.role_invites enable row level security;

-- Complaints
create sequence public.complaint_code_seq;
grant usage on sequence public.complaint_code_seq to authenticated, service_role;

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('CC-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.complaint_code_seq')::text, 5, '0')),
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  description text not null check (char_length(description) between 1 and 1000),
  location_category public.location_category not null,
  location_name text not null check (char_length(location_name) between 1 and 120),
  floor text check (char_length(floor) <= 60),
  room text check (char_length(room) <= 60),
  area_detail text check (char_length(area_detail) <= 200),
  latitude double precision,
  longitude double precision,
  gps_accuracy_m real,
  status public.complaint_status not null default 'submitted',
  waste_category text,
  department_id uuid references public.departments(id) on delete set null,
  assigned_to uuid references public.profiles(id) on delete set null,
  due_at timestamptz not null default (now() + interval '48 hours'),
  accepted_at timestamptz,
  resolved_at timestamptz,
  verified_at timestamptz,
  verified_by uuid,
  resolution_note text,
  created_at timestamptz not null default now()
);
create index complaints_reporter_created_idx on public.complaints (reporter_id, created_at desc);
create index complaints_assigned_to_idx on public.complaints (assigned_to, created_at desc);
create index complaints_department_id_idx on public.complaints (department_id);
create index complaints_status_idx on public.complaints (status);
create index complaints_created_at_idx on public.complaints (created_at desc, id);
grant select on public.complaints to authenticated;
grant insert (description, location_category, location_name, floor, room, area_detail, latitude, longitude, gps_accuracy_m)
  on public.complaints to authenticated;
grant all on public.complaints to service_role;
alter table public.complaints enable row level security;
create policy "Signed-in users can view complaints" on public.complaints for select to authenticated using (true);
create policy "Users report as themselves" on public.complaints for insert to authenticated
  with check (reporter_id = (select auth.uid()));

-- Complaint photos
create table public.complaint_images (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  kind public.image_kind not null default 'report',
  path text not null,
  uploaded_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index complaint_images_complaint_id_idx on public.complaint_images (complaint_id);
create index complaint_images_uploaded_by_idx on public.complaint_images (uploaded_by);
grant select, insert on public.complaint_images to authenticated;
grant all on public.complaint_images to service_role;
alter table public.complaint_images enable row level security;
create policy "Signed-in users can view complaint photos" on public.complaint_images for select to authenticated using (true);
create policy "Reporters and assigned employees add photos" on public.complaint_images for insert to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and path like ((select auth.uid())::text || '/%')
    and exists (
      select 1 from public.complaints c
      where c.id = complaint_id
        and (
          (kind = 'report' and c.reporter_id = (select auth.uid()))
          or (kind in ('before', 'after') and c.assigned_to = (select auth.uid()) and c.status in ('assigned', 'in_progress'))
        )
    )
  );

-- Employee assignments
create table public.complaint_assignments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  employee_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid,
  assigned_at timestamptz not null default now(),
  accepted_at timestamptz
);
create index complaint_assignments_complaint_id_idx on public.complaint_assignments (complaint_id, assigned_at desc);
create index complaint_assignments_employee_id_idx on public.complaint_assignments (employee_id);
grant select on public.complaint_assignments to authenticated;
grant all on public.complaint_assignments to service_role;
alter table public.complaint_assignments enable row level security;
create policy "Signed-in users can view assignments" on public.complaint_assignments for select to authenticated using (true);

-- Status history
create table public.complaint_status_history (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  status public.complaint_status not null,
  changed_by uuid,
  note text,
  created_at timestamptz not null default now()
);
create index complaint_status_history_complaint_idx on public.complaint_status_history (complaint_id, created_at);
grant select on public.complaint_status_history to authenticated;
grant all on public.complaint_status_history to service_role;
alter table public.complaint_status_history enable row level security;
create policy "Signed-in users can view status history" on public.complaint_status_history for select to authenticated using (true);

-- Points and badges
create table public.student_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  points integer not null default 0,
  complaint_id uuid references public.complaints(id) on delete set null,
  created_at timestamptz not null default now()
);
create index student_activities_user_idx on public.student_activities (user_id, created_at desc);
create index student_activities_complaint_idx on public.student_activities (complaint_id);
grant select on public.student_activities to authenticated;
grant all on public.student_activities to service_role;
alter table public.student_activities enable row level security;
create policy "Users see own activity, admins see all" on public.student_activities for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.badges (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null,
  icon text not null,
  points_required integer not null
);
grant select on public.badges to authenticated;
grant all on public.badges to service_role;
alter table public.badges enable row level security;
create policy "Signed-in users can read badges" on public.badges for select to authenticated using (true);

create table public.user_badges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_id uuid not null references public.badges(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);
create index user_badges_badge_id_idx on public.user_badges (badge_id);
grant select on public.user_badges to authenticated;
grant all on public.user_badges to service_role;
alter table public.user_badges enable row level security;
create policy "Signed-in users can view earned badges" on public.user_badges for select to authenticated using (true);

-- Internal: award points and badges
create or replace function public.award_points(_user uuid, _kind text, _points integer, _complaint uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.student_activities (user_id, kind, points, complaint_id) values (_user, _kind, _points, _complaint);
  update public.profiles set points = points + _points where id = _user;
  insert into public.user_badges (user_id, badge_id)
    select _user, b.id from public.badges b join public.profiles p on p.id = _user
    where b.points_required <= p.points
    on conflict do nothing;
end $$;
revoke execute on function public.award_points(uuid, text, integer, uuid) from public, anon, authenticated;

-- New complaint: route to a department, start the timeline, award points
create or replace function public.complaints_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.department_id := (select d.id from public.departments d where new.location_category = any (d.handles) order by d.name limit 1);
  return new;
end $$;
create trigger complaints_before_insert before insert on public.complaints
  for each row execute function public.complaints_before_insert();

create or replace function public.complaints_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.complaint_status_history (complaint_id, status, changed_by) values (new.id, 'submitted', new.reporter_id);
  perform public.award_points(new.reporter_id, 'report_submitted', 10, new.id);
  return new;
end $$;
create trigger complaints_after_insert after insert on public.complaints
  for each row execute function public.complaints_after_insert();
revoke execute on function public.complaints_before_insert() from public, anon, authenticated;
revoke execute on function public.complaints_after_insert() from public, anon, authenticated;

-- Admin: assign a complaint to an employee
create or replace function public.assign_complaint(_complaint uuid, _employee uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _status public.complaint_status; _dept uuid;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Only administrators can assign complaints'; end if;
  if not public.has_role(_employee, 'employee') then raise exception 'That person is not a college employee'; end if;
  select status into _status from public.complaints where id = _complaint for update;
  if _status is null then raise exception 'Complaint not found'; end if;
  if _status in ('resolved', 'verified') then raise exception 'This complaint is already resolved'; end if;
  select department_id into _dept from public.profiles where id = _employee;
  update public.complaints
    set assigned_to = _employee, department_id = coalesce(_dept, department_id), status = 'assigned', accepted_at = null
    where id = _complaint;
  insert into public.complaint_assignments (complaint_id, employee_id, assigned_by) values (_complaint, _employee, auth.uid());
  insert into public.complaint_status_history (complaint_id, status, changed_by) values (_complaint, 'assigned', auth.uid());
end $$;

-- Employee: accept an assigned complaint
create or replace function public.accept_complaint(_complaint uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.complaints set status = 'in_progress', accepted_at = now()
    where id = _complaint and assigned_to = auth.uid() and status = 'assigned';
  if not found then raise exception 'This complaint is not waiting for you to accept it'; end if;
  update public.complaint_assignments set accepted_at = now()
    where complaint_id = _complaint and employee_id = auth.uid() and accepted_at is null;
  insert into public.complaint_status_history (complaint_id, status, changed_by) values (_complaint, 'in_progress', auth.uid());
end $$;

-- Employee: mark resolved (needs an "after" photo)
create or replace function public.resolve_complaint(_complaint uuid, _note text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.complaint_images where complaint_id = _complaint and kind = 'after') then
    raise exception 'Upload an after-cleaning photo before marking this resolved';
  end if;
  update public.complaints set status = 'resolved', resolved_at = now(), resolution_note = nullif(left(trim(coalesce(_note, '')), 500), '')
    where id = _complaint and assigned_to = auth.uid() and status = 'in_progress';
  if not found then raise exception 'Accept this complaint before resolving it'; end if;
  insert into public.complaint_status_history (complaint_id, status, changed_by, note)
    values (_complaint, 'resolved', auth.uid(), nullif(left(trim(coalesce(_note, '')), 500), ''));
end $$;

-- Admin: verify a resolution, or send it back
create or replace function public.verify_complaint(_complaint uuid, _approve boolean, _note text)
returns void language plpgsql security definer set search_path = public as $$
declare _reporter uuid; _clean_note text := nullif(left(trim(coalesce(_note, '')), 500), '');
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Only administrators can verify resolutions'; end if;
  if _approve then
    update public.complaints set status = 'verified', verified_at = now(), verified_by = auth.uid()
      where id = _complaint and status = 'resolved' returning reporter_id into _reporter;
    if not found then raise exception 'Only resolved complaints can be verified'; end if;
    insert into public.complaint_status_history (complaint_id, status, changed_by, note) values (_complaint, 'verified', auth.uid(), _clean_note);
    perform public.award_points(_reporter, 'report_verified', 20, _complaint);
  else
    update public.complaints set status = 'in_progress', resolved_at = null
      where id = _complaint and status = 'resolved';
    if not found then raise exception 'Only resolved complaints can be sent back'; end if;
    insert into public.complaint_status_history (complaint_id, status, changed_by, note)
      values (_complaint, 'in_progress', auth.uid(), coalesce(_clean_note, 'Sent back by administrator'));
  end if;
end $$;

-- Admin: change someone's role
create or replace function public.set_user_role(_user uuid, _role public.app_role, _department uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Only administrators can change roles'; end if;
  if _user = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if not exists (select 1 from public.profiles where id = _user) then raise exception 'User not found'; end if;
  delete from public.user_roles where user_id = _user;
  insert into public.user_roles (user_id, role) values (_user, _role);
  update public.profiles set department_id = case when _role = 'employee' then _department else null end where id = _user;
end $$;

revoke execute on function public.assign_complaint(uuid, uuid) from public, anon;
revoke execute on function public.accept_complaint(uuid) from public, anon;
revoke execute on function public.resolve_complaint(uuid, text) from public, anon;
revoke execute on function public.verify_complaint(uuid, boolean, text) from public, anon;
revoke execute on function public.set_user_role(uuid, public.app_role, uuid) from public, anon;
grant execute on function public.assign_complaint(uuid, uuid) to authenticated;
grant execute on function public.accept_complaint(uuid) to authenticated;
grant execute on function public.resolve_complaint(uuid, text) to authenticated;
grant execute on function public.verify_complaint(uuid, boolean, text) to authenticated;
grant execute on function public.set_user_role(uuid, public.app_role, uuid) to authenticated;

-- Statistics (run with the caller's access)
create or replace function public.campus_stats()
returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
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
  )
$$;

create or replace function public.my_report_stats()
returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'total', count(*),
    'pending', count(*) filter (where status not in ('resolved', 'verified')),
    'resolved', count(*) filter (where status in ('resolved', 'verified'))
  ) from complaints where reporter_id = auth.uid()
$$;

create or replace function public.employee_performance()
returns table (employee_id uuid, full_name text, department text, assigned bigint, open bigint, resolved bigint, overdue bigint, avg_hours numeric)
language sql stable set search_path = public as $$
  select p.id, p.full_name, d.name,
    count(c.id),
    count(c.id) filter (where c.status in ('assigned', 'in_progress')),
    count(c.id) filter (where c.status in ('resolved', 'verified')),
    count(c.id) filter (where c.status in ('assigned', 'in_progress') and c.due_at < now()),
    round((avg(extract(epoch from (c.resolved_at - c.created_at))) filter (where c.resolved_at is not null) / 3600)::numeric, 1)
  from user_roles ur
  join profiles p on p.id = ur.user_id
  left join departments d on d.id = p.department_id
  left join complaints c on c.assigned_to = p.id
  where ur.role = 'employee'
  group by p.id, p.full_name, d.name
  order by count(c.id) desc, p.full_name
$$;

revoke execute on function public.campus_stats() from public, anon;
revoke execute on function public.my_report_stats() from public, anon;
revoke execute on function public.employee_performance() from public, anon;
grant execute on function public.campus_stats() to authenticated;
grant execute on function public.my_report_stats() to authenticated;
grant execute on function public.employee_performance() to authenticated;

-- Sign-up: create the profile and the role
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare _role public.app_role; _dept uuid;
begin
  select role, department_id into _role, _dept from public.role_invites where lower(email) = lower(new.email);
  insert into public.profiles (id, full_name, student_id, department_id)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1), ''), 120),
    nullif(left(coalesce(new.raw_user_meta_data ->> 'student_id', ''), 40), ''),
    _dept
  );
  insert into public.user_roles (user_id, role) values (new.id, coalesce(_role, 'student'));
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Photo storage access
create policy "Signed-in users view complaint photos" on storage.objects for select to authenticated
  using (bucket_id = 'complaint-images');
create policy "Users upload complaint photos to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'complaint-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Reference rows
insert into public.departments (name, description, handles) values
  ('Housekeeping', 'Academic blocks, corridors and common areas', '{department,other}'),
  ('Hostel Maintenance', 'Hostel blocks and surroundings', '{hostel}'),
  ('Canteen Services', 'Canteen and food areas', '{canteen}'),
  ('Grounds & Garden', 'Playgrounds, lawns and gardens', '{playground,garden}'),
  ('Estate & Security', 'Parking areas and campus roads', '{parking}');

insert into public.locations (category, name) values
  ('department', 'Computer Science & Engineering'),
  ('department', 'Information Science & Engineering'),
  ('department', 'Artificial Intelligence & Machine Learning'),
  ('department', 'Electronics & Communication Engineering'),
  ('department', 'Electrical & Electronics Engineering'),
  ('department', 'Mechanical Engineering'),
  ('department', 'Civil Engineering'),
  ('department', 'Chemical Engineering'),
  ('department', 'Biotechnology'),
  ('department', 'Textile Technology'),
  ('department', 'Industrial & Production Engineering'),
  ('department', 'MBA'),
  ('department', 'MCA'),
  ('hostel', 'Boys Hostel - Block A'),
  ('hostel', 'Boys Hostel - Block B'),
  ('hostel', 'Girls Hostel'),
  ('playground', 'Cricket Ground'),
  ('playground', 'Football Ground'),
  ('playground', 'Basketball Court'),
  ('playground', 'Volleyball Court'),
  ('playground', 'Indoor Stadium'),
  ('canteen', 'Main Canteen'),
  ('canteen', 'Food Court'),
  ('parking', 'Main Gate Parking'),
  ('parking', 'Staff Parking'),
  ('parking', 'Student Two-Wheeler Parking'),
  ('garden', 'Central Garden'),
  ('garden', 'Library Lawn'),
  ('other', 'Central Library'),
  ('other', 'Auditorium'),
  ('other', 'Administrative Block'),
  ('other', 'Main Gate'),
  ('other', 'Workshop Area');

insert into public.badges (name, description, icon, points_required) values
  ('First Report', 'Reported your first cleanliness issue', 'sprout', 10),
  ('Campus Guardian', 'Earned 50 points keeping the campus clean', 'shield-check', 50),
  ('Clean Champion', 'Earned 150 points keeping the campus clean', 'award', 150),
  ('Green Legend', 'Earned 400 points keeping the campus clean', 'trophy', 400);