import { getStudentsForEnroll, getActiveCoursesForEnroll } from "@/db/queries/admin-enroll";
import { enrollStudentAction } from "./actions";

export default async function AdminEnrollPage({
  searchParams,
}: {
  searchParams: Promise<{ enrolled?: string }>;
}) {
  const [{ enrolled }, students, courses] = await Promise.all([
    searchParams,
    getStudentsForEnroll(),
    getActiveCoursesForEnroll(),
  ]);

  return (
    <div className="max-w-md">
      <h1 className="text-xl font-semibold">Enroll on behalf</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        For off-form/direct sales (FR-ACC-3). Self-service checkout lands in Phase 3.
      </p>

      {enrolled === "1" && (
        <p className="bg-success/10 text-success mt-4 rounded-sm p-3 text-sm">Student enrolled.</p>
      )}

      <form action={enrollStudentAction} className="mt-6 space-y-4">
        <div>
          <label htmlFor="studentId" className="text-sm font-medium">
            Student
          </label>
          <select
            id="studentId"
            name="studentId"
            required
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          >
            <option value="">Select a student</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name} ({s.email})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="courseId" className="text-sm font-medium">
            Course
          </label>
          <select
            id="courseId"
            name="courseId"
            required
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          >
            <option value="">Select a course</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="bg-primary text-primary-foreground rounded-sm px-4 py-2 text-sm font-medium"
        >
          Enroll
        </button>
      </form>
    </div>
  );
}
