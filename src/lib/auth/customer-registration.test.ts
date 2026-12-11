import { afterEach, describe, expect, it, vi } from "vitest";
import { canUseSignupSession } from "./customer-registration";

vi.mock("server-only", () => ({}));
afterEach(() => vi.unstubAllEnvs());

describe("using a Supabase signup session", () => {
  function configure(environment: string, url: string, allowed?: string) {
    vi.stubEnv("NODE_ENV", environment);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
    vi.stubEnv("ALLOW_UNVERIFIED_PHONE_SIGNUP", allowed);
  }

  it("requires development mode, a loopback backend, and an explicit opt-in", () => {
    configure("development", "http://127.0.0.1:54321", "true");
    expect(canUseSignupSession()).toBe(true);
    configure("development", "http://[::1]:54321", "true");
    expect(canUseSignupSession()).toBe(true);
    configure("development", "http://127.0.0.1:54321");
    expect(canUseSignupSession()).toBe(false);
  });

  it("rejects automatically issued signup sessions outside loopback development", () => {
    configure("production", "http://localhost:54321", "true");
    expect(canUseSignupSession()).toBe(false);
    configure("production", "https://project.example.test");
    expect(canUseSignupSession()).toBe(false);
    configure("development", "http://localhost@external.example.test", "true");
    expect(canUseSignupSession()).toBe(false);
  });
});
