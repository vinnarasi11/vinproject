import { connection } from "next/server";
import { NextResponse } from "next/server";

import { getAdminUser } from "@/lib/auth/require-admin";

export async function GET() {
  await connection();
  try {
    const admin = await getAdminUser();

    if (!admin) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized administrator.",
        },
        {
          status: 403,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    return NextResponse.json(
      {
        success: true,
        admin,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Admin session error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to verify administrator.",
      },
      {
        status: 500,
      }
    );
  }
}