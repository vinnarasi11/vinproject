import AccountSettings from "@/components/auth/AccountSettings";
import ProfileForm from "@/components/auth/ProfileForm";

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 data-page="settings" className="studio-page-heading text-2xl font-semibold text-violet-950">Account Settings</h1>
      <ProfileForm inSettings />
      <AccountSettings />
    </div>
  );
}
