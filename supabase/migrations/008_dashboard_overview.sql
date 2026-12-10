BEGIN;
CREATE FUNCTION public.get_dashboard_overview()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
WITH customer_events AS MATERIALIZED (
    SELECT id, title, host_name, category, status, event_date, created_at, updated_at
    FROM public.events WHERE owner_id = auth.uid()
), months AS (
    SELECT month_start
    FROM generate_series(
        date_trunc('month', now() AT TIME ZONE 'UTC') - interval '5 months',
        date_trunc('month', now() AT TIME ZONE 'UTC'), interval '1 month'
    ) month_start
), monthly_counts AS (
    SELECT date_trunc('month', created_at AT TIME ZONE 'UTC') AS month_start, count(*) AS total
    FROM customer_events
    WHERE created_at >= (SELECT min(month_start) AT TIME ZONE 'UTC' FROM months)
    GROUP BY 1
)
SELECT jsonb_build_object(
    'statistics', (SELECT jsonb_build_object('totalInvitations', count(*),
        'draftInvitations', count(*) FILTER (WHERE status = 'draft'),
        'publishedInvitations', count(*) FILTER (WHERE status = 'published'),
        'archivedInvitations', count(*) FILTER (WHERE status = 'archived')) FROM customer_events),
    'categories', (SELECT jsonb_agg(jsonb_build_object('category', c.category, 'count', coalesce(ec.total,0)) ORDER BY c.position)
        FROM unnest(ARRAY['wedding','birthday','engagement','celebration']) WITH ORDINALITY c(category, position)
        LEFT JOIN (SELECT category, count(*) AS total FROM customer_events GROUP BY category) ec USING (category)),
    'monthlyActivity', (SELECT jsonb_agg(jsonb_build_object('month', to_char(m.month_start,'Mon YYYY'),
        'count', coalesce(mc.total,0)) ORDER BY m.month_start)
        FROM months m LEFT JOIN monthly_counts mc USING (month_start)),
    'recentInvitations', coalesce((SELECT jsonb_agg(to_jsonb(recent) ORDER BY recent.updated_at DESC, recent.id)
        FROM (SELECT * FROM customer_events ORDER BY updated_at DESC, id LIMIT 5) recent), '[]'::jsonb)
)
$$;
REVOKE ALL ON FUNCTION public.get_dashboard_overview() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_dashboard_overview() TO authenticated;
COMMIT;
