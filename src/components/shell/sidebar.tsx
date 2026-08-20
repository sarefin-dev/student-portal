import Link from "next/link";
import { LayoutDashboard, BookOpen, CreditCard, Download, Award, Users, ClipboardCheck } from "lucide-react";
import type { Profile } from "@/lib/auth";

const NAV_BY_ROLE: Record<Profile["role"], { href: string; label: string; icon: typeof LayoutDashboard }[]> = {
  student: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/courses", label: "My Courses", icon: BookOpen },
    { href: "/dashboard/payments", label: "My Payments", icon: CreditCard },
    { href: "/dashboard/downloads", label: "My Downloads", icon: Download },
    { href: "/dashboard/certificates", label: "My Certificates", icon: Award },
  ],
  instructor: [
    { href: "/instructor", label: "Dashboard", icon: LayoutDashboard },
    { href: "/instructor/roster", label: "Roster & Attendance", icon: Users },
    { href: "/instructor/grading", label: "Grading Queue", icon: ClipboardCheck },
  ],
  admin: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/verification", label: "Verification Queue", icon: ClipboardCheck },
    { href: "/admin/users", label: "User Management", icon: Users },
  ],
};

export function Sidebar({ role }: { role: Profile["role"] }) {
  const items = NAV_BY_ROLE[role];

  return (
    <aside className="bg-sidebar text-sidebar-foreground border-sidebar-border hidden w-64 shrink-0 flex-col border-r md:flex">
      <div className="border-sidebar-border flex h-16 items-center border-b px-6">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          ArefinLab
        </Link>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {items.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex items-center gap-3 rounded-sm px-3 py-2 text-sm font-medium transition-colors"
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
