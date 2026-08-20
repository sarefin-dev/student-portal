import { Bell, HelpCircle } from "lucide-react";
import type { Profile } from "@/lib/auth";
import { SignOutButton } from "@/components/shell/sign-out-button";

export function Topbar({ profile }: { profile: Profile }) {
  return (
    <header className="bg-card border-border flex h-16 items-center justify-between border-b px-6">
      <div className="text-muted-foreground text-sm">
        Logged in as <span className="text-foreground font-medium">{profile.full_name}</span>{" "}
        <span className="bg-secondary text-secondary-foreground ml-2 rounded-sm px-2 py-0.5 text-xs capitalize">
          {profile.role}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <button aria-label="Help" className="text-muted-foreground hover:text-foreground">
          <HelpCircle className="h-5 w-5" />
        </button>
        <button aria-label="Notifications" className="text-muted-foreground hover:text-foreground">
          <Bell className="h-5 w-5" />
        </button>
        <SignOutButton />
      </div>
    </header>
  );
}
