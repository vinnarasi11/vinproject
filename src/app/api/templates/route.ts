import { connection } from "next/server";
import {
  getActiveTemplates,
} from "@/lib/repositories/template.repository";

import {
  successResponse,
  internalErrorResponse,
} from "@/lib/api/response";

export async function GET() {
  await connection();
  try {
    const templates =
      await getActiveTemplates();

    return successResponse(
      templates,
      "Templates retrieved successfully."
    );
  } catch (error) {
    console.error(
      "Template API error:",
      error
    );

    return internalErrorResponse();
  }
}