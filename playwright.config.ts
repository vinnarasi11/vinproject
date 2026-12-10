import { defineConfig } from "@playwright/test";

const hosted = process.env.INVITE_E2E_HOSTED === "true";
const hostedApp = "http://127.0.0.1:3199";

export default defineConfig({
  testDir: "tests/e2e",
  ...(hosted ? {
    workers: 1,
    retries: 0,
    webServer: {
      command: "node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3199",
      url: hostedApp + "/login",
      reuseExistingServer: false,
    },
  } : {}),
  use: {
    baseURL: hosted ? hostedApp : process.env.INVITE_TEST_APP_URL ?? "http://127.0.0.1:3000",
    serviceWorkers: "block",
    trace: "off",
    video: "off",
    screenshot: "off",
  },
});
