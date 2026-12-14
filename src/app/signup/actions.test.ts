import { beforeEach, describe, expect, it, vi } from "vitest";
import { loginCustomer, registerCustomer } from "./actions";

const mocks = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: mocks })),
}));
vi.mock("@/lib/auth/customer-auth-errors", () => import("../../lib/auth/customer-auth-errors"));
vi.mock("@/schemas/auth", () => import("../../schemas/auth"));

const session = { access_token: "mock-token", refresh_token: "mock-refresh-token" };

function form(values: Record<string, string>) {
  const result = new FormData();
  for (const [key, value] of Object.entries(values)) result.set(key, value);
  return result;
}

const registration = {
  name: "Test Customer",
  email: "Customer@Example.invalid",
  password: "TestPassword9",
  confirmPassword: "TestPassword9",
};

describe("customer email authentication", () => {
  beforeEach(() => vi.resetAllMocks());

  it("creates an account without an email-verification redirect and signs the customer in immediately", async () => {
    mocks.signUp.mockResolvedValue({
      data: { user: { id: "customer-id" }, session },
      error: null,
    });
    await expect(registerCustomer(form(registration))).resolves.toEqual({ signedIn: true });
    expect(mocks.signUp).toHaveBeenCalledWith({
      email: "customer@example.invalid",
      password: "TestPassword9",
      options: {
        data: { full_name: "Test Customer", contact_email: "customer@example.invalid" },
      },
    });
  });

  it("reports an existing email and refuses to pretend an unconfirmed account is signed in", async () => {
    mocks.signUp.mockResolvedValue({ data: {}, error: { code: "user_already_exists", status: 422 } });
    await expect(registerCustomer(form(registration))).resolves.toEqual({
      message: "An account with this email already exists. Please sign in.",
    });

    mocks.signUp.mockResolvedValueOnce({ data: { user: { id: "customer-id" }, session: null }, error: null });
    await expect(registerCustomer(form(registration))).resolves.toMatchObject({
      message: expect.stringContaining("Email confirmation must be disabled"),
    });
  });

  it("rejects malformed registration before calling Supabase", async () => {
    await expect(registerCustomer(form({ ...registration, confirmPassword: "DifferentPassword9" })))
      .resolves.toMatchObject({ message: "Passwords do not match." });
    await expect(registerCustomer(form({ ...registration, email: "not-an-email" })))
      .resolves.toMatchObject({ message: "Enter a valid email address." });
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  it("signs in with normalized email and requires a returned user and session", async () => {
    mocks.signInWithPassword.mockResolvedValue({ data: { user: { id: "customer-id" }, session }, error: null });
    await expect(loginCustomer(form({ email: " Customer@Example.invalid ", password: "secret" })))
      .resolves.toEqual({ signedIn: true });
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({
      email: "customer@example.invalid",
      password: "secret",
    });
    mocks.signInWithPassword.mockResolvedValueOnce({ data: { user: null, session: null }, error: null });
    await expect(loginCustomer(form({ email: "customer@example.invalid", password: "secret" })))
      .resolves.toMatchObject({ message: expect.stringContaining("session") });
  });

  it("reports invalid credentials and rejects empty login fields", async () => {
    mocks.signInWithPassword.mockResolvedValue({ data: {}, error: { code: "invalid_credentials" } });
    await expect(loginCustomer(form({ email: "customer@example.invalid", password: "wrong" })))
      .resolves.toEqual({ message: "Incorrect email address or password." });
    await expect(loginCustomer(form({ email: "", password: "" })))
      .resolves.toMatchObject({ message: expect.any(String) });
    expect(mocks.signInWithPassword).toHaveBeenCalledTimes(1);
  });
});
