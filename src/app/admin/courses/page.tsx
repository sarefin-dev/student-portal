import Link from "next/link";
import { getAllCoursesForAdmin } from "@/db/queries/admin-courses";
import { CourseStatusActions } from "./course-status-actions";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-secondary text-secondary-foreground",
  active: "bg-success text-success-foreground",
  archived: "bg-muted text-muted-foreground",
  deactivated: "bg-warning text-warning-foreground",
};

export default async function AdminCoursesPage() {
  const courses = await getAllCoursesForAdmin();

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Course lifecycle</h1>
        <Link
          href="/admin/courses/new"
          className="bg-primary text-primary-foreground rounded-sm px-4 py-2 text-sm font-medium"
        >
          Create course
        </Link>
      </div>

      {courses.length === 0 ? (
        <p className="text-muted-foreground mt-6 text-sm">No courses yet.</p>
      ) : (
        <table className="border-border mt-6 w-full border-collapse text-sm">
          <thead>
            <tr className="border-border border-b text-left">
              <th className="py-2 font-medium">Title</th>
              <th className="py-2 font-medium">Type</th>
              <th className="py-2 font-medium">Status</th>
              <th className="py-2 font-medium">Price</th>
              <th className="py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course) => (
              <tr key={course.id} className="border-border border-b">
                <td className="py-3">
                  <Link href={`/instructor/courses/${course.id}`} className="text-primary font-medium">
                    {course.title}
                  </Link>
                </td>
                <td className="py-3">{course.type}</td>
                <td className="py-3">
                  <span className={`rounded-sm px-2 py-0.5 text-xs ${STATUS_STYLES[course.status]}`}>
                    {course.status}
                  </span>
                </td>
                <td className="py-3">BDT {course.price_amount.toLocaleString()}</td>
                <td className="py-3">
                  <CourseStatusActions courseId={course.id} status={course.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
