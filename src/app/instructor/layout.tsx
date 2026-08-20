import { redirect } from "next/navigation";
import { getCurrentProfile, dashboardPathForRole } from "@/lib/auth";
import { AppShell } from "@/components/shell/app-shell";

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "instructor" && profile.role !== "admin") redirect(dashboardPathForRole(profile.role));

  return <AppShell profile={profile}>{children}</AppShell>;
}
