
import type {
  ApiResponse,
} from "@/types/api";

import type {
  DashboardOverview,
} from "@/types/dashboard";

// ==========================================
// GET DASHBOARD OVERVIEW
// ==========================================

export async function getDashboardOverview():
  Promise<ApiResponse<DashboardOverview>> {

  try {
    const response = await fetch(
      "/api/dashboard/overview",
      {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      }
    );

    const result =
      await response.json() as
        ApiResponse<DashboardOverview>;

    if (!response.ok && result.success) {
      return {
        success: false,
        message: "Unable to retrieve dashboard.",
        code: "HTTP_ERROR",
      };
    }

    return result;

  } catch {
    return {
      success: false,
      message:
        "Unable to connect to the dashboard API.",
      code: "NETWORK_ERROR",
    };
  }
}
