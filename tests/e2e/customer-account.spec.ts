import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";

const runLocal = process.env.INVITE_TEST_LOCAL_AUTH === "true";
const mobile = process.env.INVITE_TEST_MOBILE ?? "";

test.skip(!runLocal, "Requires an isolated local Supabase stack with development sign-up enabled.");

test("customer registers, edits their profile, and keeps a session across reload", async ({ page, baseURL }) => {
  expect(["localhost", "127.0.0.1", "[::1]"]).toContain(new URL(baseURL!).hostname);
  expect(mobile, "Provide an unused reserved fictional US number, such as 2025550100.").toMatch(/^20255501\d{2}$/);
  const password = "Invite9" + randomBytes(12).toString("hex");
  const newPassword = password + "New1";

  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Test Customer");
  await expect(page.getByLabel("Country code")).toHaveValue("+91");
  await page.getByLabel("Country code").fill("+1");
  await page.getByLabel("Mobile number").fill("+1 " + mobile);
  await page.getByLabel("Contact email (optional)").fill("customer@example.invalid");
  await page.locator("#password").fill(password);
  await page.locator("#confirmPassword").fill(password);
  await page.getByRole("button", { name: "Create your account" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("Welcome back, Test Customer!")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Welcome back, Test Customer!")).toBeVisible();

  await expect(page.getByRole("complementary").getByRole("link", { name: "Create Invitation" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Logout", exact: true })).toHaveCount(1);
  await page.getByRole("link", { name: "My Profile" }).click();
  await expect(page).toHaveURL(/\/dashboard\/profile$/);
  await expect(page.getByRole("heading", { name: "My Profile" })).toBeVisible();
  await expect(page.getByText(new RegExp("^[+]?1" + mobile + "$"))).toBeVisible();
  await expect(page.getByLabel("Contact email (optional)")).toHaveValue("customer@example.invalid");
  await page.getByLabel("Full name").fill("Updated Customer");
  await page.getByLabel("Language preference").selectOption("ta");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();

  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.locator("#currentPassword").fill(password);
  await page.locator("#password").fill(newPassword);
  await page.locator("#confirmPassword").fill(newPassword);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Password changed." })).toBeVisible();
  await page.getByRole("complementary").getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/dashboard/profile");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Country code").fill("+1");
  await page.getByLabel("Mobile number").fill(mobile);
  await page.locator("#password").fill(newPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Welcome back, Updated Customer!")).toBeVisible();
});
