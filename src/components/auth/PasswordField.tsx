"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordField({ name, label, newPassword = false }: {
  name: string;
  label: string;
  newPassword?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium">{label}</label>
      <div className="relative mt-2">
        <input id={name} name={name} type={visible ? "text" : "password"} required
          minLength={newPassword ? 8 : undefined} maxLength={newPassword ? 72 : undefined}
          autoComplete={newPassword ? "new-password" : "current-password"}
          className="h-12 w-full rounded-xl border border-gray-300 px-4 pr-14 focus-visible:outline-violet-600" />
        <button type="button" aria-label={visible ? "Hide " + label.toLowerCase() : "Show " + label.toLowerCase()}
          className="absolute end-0 top-0 flex h-12 w-12 items-center justify-center text-violet-700"
          onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
    </div>
  );
}
