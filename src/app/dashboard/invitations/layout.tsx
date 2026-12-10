import type { ReactNode } from "react";

export const instant = false;

export default function InvitationsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}