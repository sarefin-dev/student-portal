import { getCurrentProfile } from "@/lib/auth";

export default async function InstructorDashboardPage() {
  const profile = await getCurrentProfile();

  return (
    <div>
      <h1 className="text-xl font-semibold">Welcome, {profile?.full_name}</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        INS-01 dashboard — your courses, student counts, and the to-grade queue land here in a later
        phase. This is the Phase 1 routing stub confirming auth + role guard work end to end.
      </p>
    </div>
  );
}
