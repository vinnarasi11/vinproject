import "server-only";

import type { createClient } from "@/lib/supabase/server";
import type { DashboardOverview } from "@/types/dashboard";

export async function getDashboardOverview(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<DashboardOverview> {
  const { data, error } = await supabase.rpc("get_dashboard_overview");
  if (error) throw error;
  return data as DashboardOverview;
}
