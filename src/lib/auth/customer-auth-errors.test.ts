import { afterEach, expect, it, vi } from "vitest";
import { createCustomerAuthTrace, reportCustomerAuthFailure } from "./customer-auth-errors";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("retains allowlisted signup diagnostics from a 500 without logging the request or raw response", async () => {
  vi.stubEnv("CUSTOMER_AUTH_DIAGNOSTICS", "true");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const requestId = "a5f82d71-ab21-4d07-bb0d-dcd06a44c6f2";
  const trace = createCustomerAuthTrace(async () => Response.json({
    code: "unexpected_failure",
    msg: "Database error saving new user (SQLSTATE 42501). Private test detail.",
  }, { status: 500, headers: { "sb-request-id": requestId } }));

  const response = await trace.fetch("https://example.invalid/auth/v1/signup", { method: "POST", body: "private input" });
  expect(await response.json()).toHaveProperty("code", "unexpected_failure");
  reportCustomerAuthFailure("signup", { status: 500, message: "Database error saving new user" }, trace.get());
  expect(warn).toHaveBeenCalledWith("[customer auth]", expect.objectContaining({
    code: "unexpected_failure", status: 500, sqlstate: "42501", requestId,
  }));
  expect(JSON.stringify(warn.mock.calls)).not.toMatch(/Private test detail|private input/);
});
