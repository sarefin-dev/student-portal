import { getCurrentProfile } from "@/lib/auth";

export default async function StudentDashboardPage() {
  const profile = await getCurrentProfile();

  return (
    <div>
      <h1 className="text-xl font-semibold">Welcome back, {profile?.full_name}</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        STU-01 dashboard — resume card, upcoming classes, dues, and enrollments land here in a later
        phase. This is the Phase 1 routing stub confirming auth + role guard work end to end.
      </p>
    </div>
  );
}
