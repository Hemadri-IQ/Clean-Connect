CREATE TABLE public.campus_map_settings (
  id boolean PRIMARY KEY DEFAULT true,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT campus_map_settings_singleton_check CHECK (id = true),
  CONSTRAINT campus_map_settings_latitude_check CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT campus_map_settings_longitude_check CHECK (longitude BETWEEN -180 AND 180)
);

INSERT INTO public.campus_map_settings (id, latitude, longitude)
VALUES (true, 14.444905900258698, 75.9018138817605);

ALTER TABLE public.campus_map_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE ON public.campus_map_settings TO authenticated;

CREATE POLICY "Signed-in users can read campus map settings"
  ON public.campus_map_settings
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Administrators can update campus map settings"
  ON public.campus_map_settings
  FOR UPDATE
  TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::app_role)));

CREATE OR REPLACE FUNCTION public.campus_feed_search(
  _limit integer DEFAULT 12,
  _search text DEFAULT NULL,
  _category public.location_category DEFAULT NULL,
  _since timestamp with time zone DEFAULT NULL,
  _offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  code text,
  description text,
  location_category public.location_category,
  location_name text,
  floor text,
  room text,
  area_detail text,
  status public.complaint_status,
  waste_category text,
  due_at timestamp with time zone,
  created_at timestamp with time zone,
  resolved_at timestamp with time zone,
  department text,
  photo_path text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT c.id, c.code, c.description, c.location_category, c.location_name, c.floor, c.room, c.area_detail,
         c.status, c.waste_category, c.due_at, c.created_at, c.resolved_at, d.name,
         (SELECT ci.path
            FROM public.complaint_images ci
           WHERE ci.complaint_id = c.id AND ci.kind = 'report'
           ORDER BY ci.created_at
           LIMIT 1)
    FROM public.complaints c
    LEFT JOIN public.departments d ON d.id = c.department_id
   WHERE auth.uid() IS NOT NULL
     AND (_category IS NULL OR c.location_category = _category)
     AND (_since IS NULL OR c.created_at >= _since)
     AND (
       _search IS NULL OR btrim(_search) = '' OR
       position(
         lower(left(btrim(_search), 120)) IN
         lower(concat_ws(' ', c.code, c.description, c.location_name, c.floor, c.room, c.area_detail, c.waste_category, d.name))
       ) > 0
     )
   ORDER BY c.created_at DESC, c.id DESC
   LIMIT least(greatest(coalesce(_limit, 12), 1), 100)
  OFFSET greatest(coalesce(_offset, 0), 0)
$function$;

REVOKE ALL ON FUNCTION public.campus_feed_search(integer, text, public.location_category, timestamp with time zone, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.campus_feed_search(integer, text, public.location_category, timestamp with time zone, integer) TO authenticated, service_role;