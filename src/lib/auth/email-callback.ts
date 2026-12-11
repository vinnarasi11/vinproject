import "server-only";

import { headers } from "next/headers";

export async function emailAuthCallbackUrl() {
  // Next validates the Origin of browser Server Action requests against the host.
  const origin = (await headers()).get("origin");
  if (!origin) throw new Error("Email auth requires an application origin.");
  const url = new URL(origin);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error("Email auth requires a secure application origin.");
  }
  return new URL("/auth/callback", url.origin).toString();
}
