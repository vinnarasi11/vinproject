import { connection } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { newPasswordSchema, phoneSchema } from "@/schemas/phone";

const accountFields = {
  name: z.string().trim().min(1).max(120),
  phone: phoneSchema,
};

const commandSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("addUser"), ...accountFields, password: newPasswordSchema }),
  z.object({ action: z.literal("editUser"), id: z.uuid(), ...accountFields, password: newPasswordSchema.optional() }),
  z.object({ action: z.literal("deleteUser"), id: z.uuid() }),
  z.object({
    action: z.literal("addTemplate"),
    name: z.string().trim().min(1).max(120),
    category: z.enum(["wedding", "birthday", "engagement", "celebration"]),
    description: z.string().trim().max(500),
    background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
  z.object({ action: z.literal("deleteTemplate"), id: z.uuid() }),
]);

const perPage = 25;
const headers = { "Cache-Control": "no-store" };

function fail(message: string, status: number) {
  return Response.json({ message }, { status, headers });
}

export async function GET(request: Request) {
  await connection();
  try {
    if ((await getAdminUser())?.role !== "super_admin") return fail("Access denied.", 403);
    const supabase = createAdminClient();
    const params = new URL(request.url).searchParams;

    if (params.get("section") === "templates") {
      const { data, error } = await supabase.from("templates")
        .select("id,name,category").eq("is_listed", true).eq("is_active", true).order("name");
      if (error) throw error;
      return Response.json({ rows: data }, { headers });
    }

    const page = Number(params.get("page") ?? "1");
    if (!Number.isSafeInteger(page) || page < 1) return fail("Invalid page.", 400);

    const [accounts, roles] = await Promise.all([
      supabase.auth.admin.listUsers({ page, perPage }),
      supabase.from("admin_roles").select("user_id"),
    ]);
    if (accounts.error) throw accounts.error;
    if (roles.error) throw roles.error;

    const protectedIds = new Set(roles.data.map((role) => role.user_id));
    const lastPage = accounts.data.lastPage || page;
    const rows = accounts.data.users.map((user) => ({
      id: user.id,
      name: typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "",
      phone: user.phone ? "+" + user.phone.replace(/^\+/, "") : "",
      email: user.email,
      protected: protectedIds.has(user.id),
    }));
    return Response.json({ rows, lastPage }, { headers });
  } catch (error) {
    console.error("Admin listing failed", error);
    return fail("Unable to load records.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminUser();
    if (admin?.role !== "super_admin") return fail("Access denied.", 403);

    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      return fail("Expected a JSON request.", 415);
    }

    const parsed = commandSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("Check the values and try again.", 400);

    const command = parsed.data;
    const supabase = createAdminClient();

    if (command.action === "editUser" || command.action === "deleteUser") {
      const { data, error } = await supabase.from("admin_roles")
        .select("id").eq("user_id", command.id).maybeSingle();
      if (error) throw error;
      if (data || command.id === admin.id) return fail("Administrator accounts are protected.", 403);
    }

    switch (command.action) {
      case "addUser": {
        const { error } = await supabase.auth.admin.createUser({
          phone: command.phone,
          phone_confirm: true,
          password: command.password,
          user_metadata: { full_name: command.name },
        });
        if (error) return fail(error.message, 400);
        break;
      }
      case "editUser": {
        const { data, error: lookupError } = await supabase.auth.admin.getUserById(command.id);
        if (lookupError) return fail(lookupError.message, 400);
        const samePhone = data.user.phone?.replace(/^\+/, "") === command.phone.slice(1);
        const { error } = await supabase.auth.admin.updateUserById(command.id, {
          ...(samePhone ? {} : { phone: command.phone, phone_confirm: true }),
          ...(command.password ? { password: command.password } : {}),
          user_metadata: { full_name: command.name },
        });
        if (error) return fail(error.message, 400);
        break;
      }
      case "deleteUser": {
        const { error } = await supabase.auth.admin.deleteUser(command.id);
        if (error) return fail(error.message, 400);
        break;
      }
      case "addTemplate": {
        const { error } = await supabase.rpc("create_catalog_template", {
          p_name: command.name,
          p_category: command.category,
          p_description: command.description,
          p_background: command.background,
          p_accent: command.accent,
        });
        if (error) throw error;
        break;
      }
      case "deleteTemplate": {
        const { error } = await supabase.from("templates")
          .update({ is_listed: false }).eq("id", command.id);
        if (error) throw error;
        break;
      }
    }

    return Response.json({ success: true }, { headers });
  } catch (error) {
    console.error("Admin update failed", error);
    return fail("Unable to save changes.", 500);
  }
}
