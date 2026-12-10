import Image from "next/image";
import type { AuthUser } from "@/types/auth";

export default function CustomerAvatar({ user }: { user: Pick<AuthUser, "avatarUrl" | "name" | "needsName"> | null }) {
  const name = user?.needsName ? "" : user?.name;
  const initials = name?.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join("").toUpperCase() || "IS";

  return user?.avatarUrl ? (
    <Image src={user.avatarUrl} alt="" width={40} height={40} unoptimized className="h-10 w-10 shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-100 text-sm font-semibold text-violet-800">{initials}</span>
  );
}
