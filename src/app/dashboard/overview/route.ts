import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

import {
  successResponse,
  unauthorizedResponse,
  internalErrorResponse,
} from "@/lib/api/response";

import {
  getDashboardOverview,
} from "@/lib/repositories/dashboard.repository";

// ==========================================
// GET DASHBOARD OVERVIEW
// ==========================================

export async function GET() {
  await connection();
  try {
    const supabase = await createClient();

    // ======================================
    // AUTHENTICATION
    // ======================================

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return unauthorizedResponse();
    }

    // ======================================
    // FETCH DASHBOARD DATA
    // ======================================

    const dashboard =
      await getDashboardOverview(supabase);

    return successResponse(
      dashboard,
      "Dashboard retrieved successfully."
    );

  } catch (error) {
    console.error(
      "Dashboard overview error:",
      error
    );

    return internalErrorResponse();
  }
}
