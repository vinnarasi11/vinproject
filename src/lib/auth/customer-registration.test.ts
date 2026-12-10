import { afterEach, describe, expect, it, vi } from "vitest";
import { allowDevelopmentRegistration } from "./customer-registration";

vi.mock("server-only", () => ({}));
afterEach(() => vi.unstubAllEnvs());

describe("unverified phone registration", () => {
  function configure(environment: string, url: string, allowed?: string) {
    vi.stubEnv("NODE_ENV", environment);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
    vi.stubEnv("ALLOW_UNVERIFIED_PHONE_SIGNUP", allowed);
  }

  it("requires development mode, a loopback backend, and an explicit opt-in", () => {
    configure("development", "http://127.0.0.1:54321", "true");
    expect(allowDevelopmentRegistration()).toBe(true);
    configure("development", "http://[::1]:54321", "true");
    expect(allowDevelopmentRegistration()).toBe(true);
    configure("development", "http://127.0.0.1:54321");
    expect(allowDevelopmentRegistration()).toBe(false);
  });

  it("rejects production mode and hosted or spoofed destinations", () => {
    configure("production", "http://localhost:54321", "true");
    expect(allowDevelopmentRegistration()).toBe(false);
    configure("development", "https://project.example.test", "true");
    expect(allowDevelopmentRegistration()).toBe(false);
    configure("development", "http://localhost@external.example.test", "true");
    expect(allowDevelopmentRegistration()).toBe(false);
  });
});
