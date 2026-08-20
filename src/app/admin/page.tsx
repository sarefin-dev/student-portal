import { getCurrentProfile } from "@/lib/auth";

export default async function AdminDashboardPage() {
  const profile = await getCurrentProfile();

  return (
    <div>
      <h1 className="text-xl font-semibold">Welcome, {profile?.full_name}</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        ADM-01 dashboard — revenue summary, verification-queue count, and at-risk students land here
        in a later phase. This is the Phase 1 routing stub confirming auth + role guard work end to
        end.
      </p>
    </div>
  );
}
