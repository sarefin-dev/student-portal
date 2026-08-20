import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { SignOutButton } from "@/components/shell/sign-out-button";

export default async function ClassroomLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "student" && profile.role !== "admin") redirect("/dashboard");

  return (
    <div className="min-h-screen">
      <header className="bg-sidebar text-sidebar-foreground flex h-14 items-center justify-between px-6">
        <div className="flex items-center gap-4 text-sm">
          <Link href="/dashboard" className="hover:underline">
            &larr; Exit to dashboard
          </Link>
          <Link href={`/classroom/${courseId}`} className="font-medium hover:underline">
            Course home
          </Link>
        </div>
        <SignOutButton className="text-sidebar-foreground/80 hover:text-sidebar-foreground text-sm font-medium" />
      </header>
      <main className="bg-background min-h-[calc(100vh-3.5rem)] p-6">{children}</main>
    </div>
  );
}
