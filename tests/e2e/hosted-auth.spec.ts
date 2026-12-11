import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

test.skip(process.env.INVITE_E2E_HOSTED !== "true", "Hosted E2E is opt-in via npm run test:e2e:hosted.");
test.describe.configure({ mode: "serial", timeout: 120_000 });

const app = "http://127.0.0.1:3199";
const options = { auth: { persistSession: false, autoRefreshToken: false } };


async function fillCustomerLogin(page: Page, phone: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Country code").fill("+1");
  await page.getByLabel("Mobile number").fill(phone.slice(1));
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function fillAdminLogin(page: Page, email: string, password: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Admin email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Admin Login" }).click();
}

test("hosted customer and administrator authentication, roles, and data isolation", async ({ page, browser, baseURL }) => {
  const ref = process.env.INVITE_E2E_TEST_REF ?? "";
  const marker = process.env.INVITE_E2E_MARKER ?? "";
  const apiUrl = "https://" + ref + ".supabase.co";
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const phones = [process.env.INVITE_E2E_PHONE_A ?? "", process.env.INVITE_E2E_PHONE_B ?? ""];
  const otp = process.env.INVITE_E2E_OTP ?? "";
  if (
    baseURL !== app || !/^[a-z]{20}$/.test(ref) || ref === "dorczgjrlcudtoghxnye" ||
    apiUrl !== process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !publicKey || !serviceKey || publicKey === serviceKey || !/^[a-zA-Z0-9-]{32,80}$/.test(marker) ||
    !/^\d{6}$/.test(otp) || phones[0] === phones[1] || phones.some((phone) => !/^120255501\d{2}$/.test(phone))
  ) throw new Error("Hosted test isolation checks failed.");

  const privileged = createClient(apiUrl, serviceKey, options);
  const publicClient = () => createClient(apiUrl, publicKey, options);
  const { data: guard, error: guardError } = await privileged.from("hosted_e2e_guard")
    .select("marker").eq("project_ref", ref).maybeSingle();
  if (guardError || guard?.marker !== marker) throw new Error("Hosted test marker check failed.");

  async function isolate(target: Page) {
    await target.route("**/*", (route) => {
      const origin = new URL(route.request().url()).origin;
      return origin === app || origin === apiUrl ? route.continue() : route.abort();
    });
  }
  await isolate(page);

  const run = randomBytes(16).toString("hex");
  const password = "Invite9" + randomBytes(18).toString("hex");
  const changedPassword = "New1" + password;
  const recoveredPassword = "Reset2" + password;
  const created = new Set<string>();
  const galleryFolders = new Map<string, string>();
  const signOutFixtures: Array<() => Promise<unknown>> = [];

  async function register(phone: string, name: string) {
    const client = publicClient();
    signOutFixtures.push(() => client.auth.signOut({ scope: "local" }));
    const { data, error } = await client.auth.signUp({
      phone: "+" + phone, password,
      options: { data: { full_name: name, contact_email: "guest@example.invalid", hosted_e2e_run: run } },
    });
    if (error || !data.user || data.user.user_metadata?.hosted_e2e_run !== run) {
      throw new Error("Test registration failed or its phone is already in use.");
    }
    created.add(data.user.id);
    if (data.session) throw new Error("Test project must require phone confirmation.");
    const verified = await client.auth.verifyOtp({ phone: "+" + phone, token: otp, type: "sms" });
    if (verified.error || verified.data.user?.id !== data.user.id || !verified.data.session) {
      throw new Error("Native test-phone verification failed.");
    }
    return { id: data.user.id, client };
  }

  try {
    await test.step("Registration, login, profile, password change, logout, and refresh", async () => {
      await page.goto("/signup");
      await expect(page.getByRole("button", { name: "Create your account" })).toBeEnabled();
      const customer = await register(phones[0], "Test Customer");
      const other = await register(phones[1], "Second Test Customer");
      const createdProfile = await customer.client.from("profiles")
        .select("id,phone,full_name,contact_email").eq("id", customer.id).single();
      expect(createdProfile.error).toBeNull();
      expect(createdProfile.data).toMatchObject({
        id: customer.id, full_name: "Test Customer", contact_email: "guest@example.invalid",
      });
      expect(createdProfile.data?.phone?.replace(/^\+/, "")).toBe(phones[0]);

      const duplicate = await publicClient().auth.signUp({
        phone: "+" + phones[0], password, options: { data: { hosted_e2e_run: run + "-duplicate" } },
      });
      expect(Boolean(duplicate.data.session)).toBe(false);
      if (duplicate.data.user?.id && duplicate.data.user.id !== customer.id &&
          duplicate.data.user.user_metadata?.hosted_e2e_run === run + "-duplicate") {
        // Supabase may obfuscate a duplicate signup. A successful read distinguishes a stored user.
        const lookup = await privileged.auth.admin.getUserById(duplicate.data.user.id);
        if (lookup.data.user?.user_metadata?.hosted_e2e_run === run + "-duplicate") {
          created.add(lookup.data.user.id);
          throw new Error("Duplicate phone registration created a second stored account.");
        }
      }

      await fillCustomerLogin(page, phones[0], password + "Wrong");
      await expect(page.getByText("Incorrect mobile number or password.")).toBeVisible();
      await page.locator("#password").fill(password);
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(page.getByText("Welcome back, Test Customer!")).toBeVisible();
      await page.reload();
      await expect(page.getByText("Welcome back, Test Customer!")).toBeVisible();
      const secondSession = await browser.newContext({ baseURL: app, serviceWorkers: "block" });
      try {
        const secondPage = await secondSession.newPage();
        await isolate(secondPage);
        await secondPage.goto("/login");
        await secondPage.getByLabel("Mobile number").fill("+" + phones[1]);
        await secondPage.locator("#password").fill(password);
        await secondPage.getByRole("button", { name: "Sign in" }).click();
        await expect(secondPage).toHaveURL(/\/dashboard$/);
        await expect(secondPage.getByText("Welcome back, Second Test Customer!")).toBeVisible();
        await expect(page.getByText("Welcome back, Test Customer!")).toBeVisible();
      } finally {
        await secondSession.close();
      }
      await page.goto("/dashboard/profile");
      await expect(page.getByLabel("Contact email (optional)")).toHaveValue("guest@example.invalid");
      await page.getByLabel("Full name").fill("Updated Test Customer");
      await page.getByLabel("Language preference").selectOption("ta");
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(page.getByText("Profile saved.")).toBeVisible();

      await page.goto("/dashboard/settings");
      await page.locator("#currentPassword").fill(password + "Wrong");
      await page.locator("#password").fill(changedPassword);
      await page.locator("#confirmPassword").fill(changedPassword);
      await page.getByRole("button", { name: "Change password" }).click();
      await expect(page.getByText("Could not change your password.", { exact: false })).toBeVisible();
      await page.locator("#currentPassword").fill(password);
      await page.getByRole("button", { name: "Change password" }).click();
      await expect(page.getByRole("status").filter({ hasText: "Password changed." })).toBeVisible();
      await page.getByRole("complementary").getByRole("button", { name: "Logout" }).click();
      await expect(page).toHaveURL(/\/login$/);
      await page.goto("/dashboard/profile");
      await expect(page).toHaveURL(/\/login$/);
      await fillCustomerLogin(page, phones[0], changedPassword);
      await expect(page.getByText("Welcome back, Updated Test Customer!")).toBeVisible();

      await page.getByRole("complementary").getByRole("button", { name: "Logout" }).click();
      await expect(page).toHaveURL(/\/login$/);
      await page.getByRole("link", { name: "Forgot password?" }).click();
      await page.getByLabel("Country code").fill("+1");
      await page.getByLabel("Mobile number").fill("+" + phones[0]);
      await page.getByRole("button", { name: "Send verification code" }).click();
      await page.getByLabel("Verification code").fill(otp === "000000" ? "111111" : "000000");
      await page.getByRole("button", { name: "Verify code" }).click();
      await expect(page.getByText("The code is invalid or has expired.", { exact: false })).toBeVisible();
      await page.getByLabel("Verification code").fill(otp);
      await page.getByRole("button", { name: "Verify code" }).click();
      await page.locator("#password").fill(recoveredPassword);
      await page.locator("#confirmPassword").fill(recoveredPassword);
      await page.getByRole("button", { name: "Update password" }).click();
      await expect(page.getByText("Your password was updated.", { exact: false })).toBeVisible();
      await fillCustomerLogin(page, phones[0], recoveredPassword);
      await expect(page.getByText("Welcome back, Updated Test Customer!")).toBeVisible();

      await page.getByRole("navigation").getByRole("link", { name: "Templates", exact: true }).click();
      await expect(page).toHaveURL(/\/dashboard\/templates$/);
      await page.getByRole("navigation").getByRole("link", { name: "Events", exact: true }).click();
      await expect(page).toHaveURL(/\/dashboard\/events$/);
      await page.getByRole("link", { name: "Create event" }).click();
      await expect(page).toHaveURL(/\/dashboard\/create\?step=details$/);
      await expect(page.getByPlaceholder("e.g. Iniya's Birthday")).toBeVisible();

      const blocked = await other.client.from("profiles").select("id").eq("id", customer.id);
      expect(blocked.error ? false : blocked.data.length === 0).toBe(true);
      const modified = await other.client.from("profiles").update({ full_name: "Disallowed" })
        .eq("id", customer.id).select("id");
      expect(Boolean(modified.error) || !modified.data?.length).toBe(true);
      const reauthenticated = await customer.client.auth.signInWithPassword({ phone: "+" + phones[0], password: recoveredPassword });
      if (reauthenticated.error) throw new Error("Updated customer credentials failed outside the browser.");
      const createArgs = {
        p_template_slug: "lavender-dreams",
        p_draft_id: globalThis.crypto.randomUUID(),
        p_details: {
          title: "Hosted E2E invitation", hostName: "Test Customer", date: "", time: "",
          venue: "", address: "", description: "", mapUrl: "",
        },
        p_design: {
          backgroundColor: "#ffffff", primaryColor: "#7c3aed", textColor: "#211537",
          fontFamily: "serif", welcomeMessage: "",
        },
      };
      const [own, replay] = await Promise.all([
        customer.client.rpc("create_invitation_draft", createArgs),
        customer.client.rpc("create_invitation_draft", createArgs),
      ]);
      if (own.error || !own.data) throw new Error("The test customer could not create an invitation.");
      expect(replay.error).toBeNull();
      expect(replay.data).toBe(own.data);

      const revision = await customer.client.from("events").select("updated_at").eq("id", own.data).single();
      if (revision.error) throw new Error("Unable to read the test draft revision.");
      const editArgs = {
        p_event_id: own.data,
        p_expected_updated_at: revision.data.updated_at,
        p_design: createArgs.p_design,
      };
      const edits = await Promise.all(["First edit", "Second edit"].map((title) =>
        customer.client.rpc("update_invitation_draft", { ...editArgs, p_details: { ...createArgs.p_details, title } })));
      expect(edits.filter((result) => !result.error)).toHaveLength(1);
      expect(edits.find((result) => result.error)?.error?.code).toBe("40001");
      await page.goto(`/dashboard/create?id=${own.data}`);
      const title = page.getByPlaceholder("e.g. Iniya's Birthday");
      await expect(title).toHaveValue(/^(First|Second) edit$/);
      await page.route(`**/api/invitations/${own.data}`, async (route) => {
        if (route.request().method() !== "PATCH") return route.continue();
        const response = await route.fetch();
        expect(response.ok()).toBe(true);
        await route.abort("failed");
      }, { times: 1 });
      await title.fill("Autosave after a lost response");
      await expect.poll(async () => {
        const response = await customer.client.from("events").select("title").eq("id", own.data).single();
        return response.data?.title;
      }).toBe("Autosave after a lost response");
      await expect(page.getByRole("status").filter({ hasText: "All changes saved" })).toBeVisible({ timeout: 15_000 });
      await page.reload();
      await expect(title).toHaveValue("Autosave after a lost response");

      const cross = await other.client.from("events").select("id").eq("id", own.data);
      expect(cross.error ? false : cross.data.length === 0).toBe(true);
      const denied = await other.client.rpc("delete_invitation_draft", { p_event_id: own.data });
      expect(Boolean(denied.error)).toBe(true);
      expect((await page.request.get("/api/admin/session")).status()).toBe(403);

      const endpoint = `/api/invitations/${own.data}`;
      galleryFolders.set(customer.id, `${customer.id}/${own.data}/gallery`);
      const image = await sharp({ create: { width: 32, height: 32, channels: 3, background: "#ede9fe" } }).png().toBuffer();
      const upload = await page.request.post(endpoint + "/media", {
        multipart: { purpose: "gallery", file: { name: "gallery.png", mimeType: "image/png", buffer: image } },
      });
      expect(upload.status()).toBe(201);
      const mediaId = (await upload.json()).data.id;
      const current = await page.request.get(endpoint);
      expect(current.ok()).toBe(true);
      const { updated_at: expectedUpdatedAt } = (await current.json()).data;
      const edited = await page.request.patch(endpoint, { data: {
        details: { ...createArgs.p_details, title: "Public gallery fixture", date: "2027-01-01", time: "10:00" },
        design: { ...createArgs.p_design, galleryMediaIds: [mediaId] },
        expectedUpdatedAt,
      } });
      expect(edited.ok()).toBe(true);
      expect((await page.request.post(endpoint + "/publication")).ok()).toBe(true);
      const publicLink = await page.request.get(endpoint + "/publication");
      const { path } = (await publicLink.json()).data;
      const guest = await browser.newContext({ baseURL: app, viewport: { width: 320, height: 800 }, serviceWorkers: "block" });
      try {
        const guestPage = await guest.newPage();
        await isolate(guestPage);
        await guestPage.goto(path);
        await expect(guestPage.getByRole("heading", { name: "Gallery" })).toBeVisible();
        expect(await guestPage.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
        expect((await guest.request.get(`${path}/media/${mediaId}`)).ok()).toBe(true);
        expect((await page.request.delete(`${endpoint}/media?id=${mediaId}`)).status()).toBe(409);

        expect((await page.request.patch(endpoint + "/publication", { data: { action: "pin", pin: "654321" } })).ok()).toBe(true);
        await guestPage.reload();
        await expect(guestPage.getByRole("heading", { name: "Enter the invitation PIN" })).toBeVisible();
        expect((await guest.request.get(`${path}/media/${mediaId}`)).status()).toBe(404);
        await guestPage.getByLabel("PIN", { exact: true }).fill("654321");
        await guestPage.getByRole("button", { name: "Open invitation" }).click();
        await expect(guestPage.getByRole("heading", { name: "Gallery" })).toBeVisible();
        const rotated = await page.request.patch(endpoint + "/publication", { data: { action: "rotate" } });
        expect(rotated.ok()).toBe(true);
        expect((await guest.request.get(`${path}/media/${mediaId}`)).status()).toBe(404);
      } finally {
        await guest.close();
      }
    });

    for (const role of ["super_admin", "moderator", "analyst"] as const) {
      await test.step("Administrator password sign-in and role enforcement for " + role, async () => {
        const email = "hosted-e2e-" + run + "-" + role + "@example.test";
        const account = await privileged.auth.admin.createUser({
          email, password, email_confirm: true, app_metadata: { hosted_e2e_run: run },
        });
        if (account.error || !account.data.user) throw new Error("Unable to create disposable admin.");
        const userId = account.data.user.id;
        created.add(userId);
        const assignment = await privileged.from("admin_roles").insert({ user_id: userId, role, is_active: true });
        if (assignment.error) throw new Error("Unable to assign disposable admin role.");

        const passwordOnly = publicClient();
        signOutFixtures.push(() => passwordOnly.auth.signOut({ scope: "local" }));
        const signedIn = await passwordOnly.auth.signInWithPassword({ email, password });
        if (signedIn.error) throw new Error("Administrator password sign-in failed.");
        const workspace = await passwordOnly.rpc("get_workspace_records", { p_admin: true });
        expect(workspace.error).toBeNull();
        const moderation = await passwordOnly.rpc("moderate_invitation", { p_event_id: userId });
        expect(moderation.error?.code).toBe(role === "analyst" ? "42501" : "P0002");

        const context = await browser.newContext({ baseURL: app, serviceWorkers: "block" });
        try {
          const adminPage = await context.newPage();
          await isolate(adminPage);
          await adminPage.goto("/admin");
          await expect(adminPage).toHaveURL(/\/admin\/login$/);
          await fillAdminLogin(adminPage, email, password);
          await expect(adminPage).toHaveURL(/\/admin$/);

          await adminPage.reload();
          await expect(adminPage).toHaveURL(/\/admin$/);
          const session = await adminPage.request.get("/api/admin/session");
          expect(session.status()).toBe(200);
          expect((await session.json()).admin.role).toBe(role);
          const manage = await adminPage.request.get("/api/admin/manage");
          expect(manage.status()).toBe(role === "super_admin" ? 200 : 403);
        } finally {
          await context.close();
        }
      });
    }
  } finally {
    const failures: string[] = [];
    for (const id of created) {
      const { data, error } = await privileged.auth.admin.getUserById(id);
      const user = data?.user;
      const owned = user?.app_metadata?.hosted_e2e_run === run ||
        [run, run + "-duplicate"].includes(user?.user_metadata?.hosted_e2e_run);
      if (error || !owned) { failures.push("fixture ownership could not be verified"); continue; }
      const galleryFolder = galleryFolders.get(id);
      let mediaPaths: string[] = [];
      if (galleryFolder) {
        const bucket = privileged.storage.from("invitation-media");
        const { data: objects, error: listError } = await bucket.list(galleryFolder);
        if (listError || objects.some((object) => !/^[0-9a-f-]{36}\.webp$/.test(object.name))) {
          failures.push("fixture media ownership could not be verified");
          continue;
        }
        mediaPaths = objects.map((object) => `${galleryFolder}/${object.name}`);
        if (mediaPaths.length) {
          const { error: storageError } = await bucket.remove(mediaPaths);
          if (storageError) { failures.push("fixture media deletion failed"); continue; }
        }
      }
      const removal = await privileged.auth.admin.deleteUser(id);
      if (removal.error) failures.push("fixture deletion failed");
      else if (mediaPaths.length) {
        const { error: queueError } = await privileged.rpc("complete_invitation_media_cleanup", { p_paths: mediaPaths });
        if (queueError) failures.push("fixture media queue cleanup failed");
      }
    }
    await Promise.allSettled(signOutFixtures.map((signOut) => signOut()));
    if (failures.length) test.info().annotations.push({ type: "cleanup", description: failures.join("; ") });
    expect(failures).toEqual([]);
  }
});
