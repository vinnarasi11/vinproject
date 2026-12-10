import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";

const productionProject = "dorczgjrlcudtoghxnye";

async function main() {
  let config;
  try {
    config = parseEnv(readFileSync(".env.test.local", "utf8"));
  } catch {
    throw new Error("Hosted authentication E2E is BLOCKED: configure .env.test.local from .env.test.example.");
  }

  const ref = config.INVITE_TEST_SUPABASE_REF;
  if (!/^[a-z]{20}$/.test(ref ?? "") || ref === productionProject) {
    throw new Error("A dedicated, non-production Supabase project reference is required.");
  }
  const url = "https://" + ref + ".supabase.co";
  const publishable = config.INVITE_TEST_SUPABASE_PUBLISHABLE_KEY;
  const serviceKey = config.INVITE_TEST_SUPABASE_SERVICE_ROLE_KEY;
  const marker = config.INVITE_TEST_PROJECT_MARKER;
  const phoneOtp = config.INVITE_TEST_PHONE_OTP;
  const firstPhone = config.INVITE_TEST_CUSTOMER_PHONE;
  const secondPhone = config.INVITE_TEST_SECOND_CUSTOMER_PHONE;
  if (!publishable || !serviceKey || publishable === serviceKey
      || !/^[a-zA-Z0-9-]{32,80}$/.test(marker ?? "") || !/^\d{6}$/.test(phoneOtp ?? "")
      || !/^120255501\d{2}$/.test(firstPhone ?? "") || !/^120255501\d{2}$/.test(secondPhone ?? "") || firstPhone === secondPhone) {
    throw new Error("Set distinct test API keys, the isolation marker, OTP, and two reserved fictional phone numbers.");
  }

  const options = { auth: { autoRefreshToken: false, persistSession: false } };
  const admin = createClient(url, serviceKey, options);
  const publicClient = createClient(url, publishable, options);
  const [guard, publicGuard] = await Promise.all([
    admin.from("hosted_e2e_guard").select("project_ref,marker").eq("project_ref", ref).maybeSingle(),
    publicClient.from("hosted_e2e_guard").select("project_ref").limit(1),
  ]);
  if (guard.error || guard.data?.marker !== marker || publicGuard.data?.length) {
    throw new Error("The dedicated project marker is missing, mismatched, or publicly readable. No test mutations were attempted.");
  }

  // Pass only validated values. Next and Playwright never inherit the application's backend keys.
  const environment = {
    ...process.env,
    INVITE_E2E_HOSTED: "true",
    NODE_ENV: "development",
    INVITE_E2E_TEST_REF: ref,
    INVITE_E2E_MARKER: marker,
    INVITE_E2E_OTP: phoneOtp,
    INVITE_E2E_PHONE_A: firstPhone,
    INVITE_E2E_PHONE_B: secondPhone,
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishable,
    SUPABASE_SERVICE_ROLE_KEY: serviceKey,
    ALLOW_UNVERIFIED_PHONE_SIGNUP: "false",
    NEXT_TELEMETRY_DISABLED: "1",
  };
  const result = spawnSync(process.execPath, [
    "node_modules/@playwright/test/cli.js", "test", "hosted-auth.spec.ts",
  ], { env: environment, stdio: "inherit" });
  process.exitCode = result.status ?? 1;
}

main().catch((error) => {
  process.stderr.write((error instanceof Error ? error.message : "Hosted authentication E2E could not start.") + "\n");
  process.exitCode = 1;
});
