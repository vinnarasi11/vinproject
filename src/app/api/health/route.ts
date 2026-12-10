import { connection } from "next/server";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import { getSupabaseConfig } from "@/lib/supabase/config";

export async function GET() {
  await connection();
  try {
    const { url, key } = getSupabaseConfig();

    const supabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data, error } = await supabase.rpc(
      "health_check"
    );

    if (error || data !== "connected") {
      console.error("Supabase connection error:", error);

      return NextResponse.json(
        {
          service: "invite-studio-api",
          status: "unhealthy",
          database: "disconnected",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        service: "invite-studio-api",
        status: "healthy",
        database: "connected",
        provider: "supabase",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Health API error:", error);

    return NextResponse.json(
      {
        service: "invite-studio-api",
        status: "unhealthy",
        database: "disconnected",
      },
      { status: 503 }
    );
  }
}