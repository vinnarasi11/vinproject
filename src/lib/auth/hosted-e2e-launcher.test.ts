import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const launcher = resolve("scripts/hosted-e2e.mjs");

describe("hosted test startup guards", () => {
  it("blocks absent credentials and rejects the known production reference before network I/O", () => {
    const cwd = mkdtempSync(resolve(tmpdir(), "invite-hosted-e2e-"));
    const file = resolve(cwd, ".env.test.local");
    try {
      const missing = spawnSync(process.execPath, [launcher], { cwd, encoding: "utf8" });
      expect(missing.status).toBe(1);
      expect(missing.stderr).toContain("Hosted authentication E2E is BLOCKED");

      writeFileSync(file, "INVITE_TEST_SUPABASE_REF=dorczgjrlcudtoghxnye\n");
      try {
        const production = spawnSync(process.execPath, [launcher], { cwd, encoding: "utf8" });
        expect(production.status).toBe(1);
        expect(production.stderr).toContain("dedicated, non-production Supabase project");
      } finally {
        unlinkSync(file);
      }
    } finally {
      rmdirSync(cwd);
    }
  });
});
