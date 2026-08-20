import Link from "next/link";
import { getCatalogCourses } from "@/db/queries/courses";

const TYPE_LABEL: Record<string, string> = {
  live_cohort: "Live Cohort",
  recorded: "Recorded",
  text_based: "Text-based",
  mixed: "Mixed",
};

export default async function CatalogPage() {
  const courses = await getCatalogCourses();

  return (
    <main className="mx-auto max-w-5xl p-8">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold">ArefinLab Student Portal</h1>
        <p className="text-muted-foreground mt-1">Courses, live cohorts, and resources.</p>
      </header>

      {courses.length === 0 ? (
        <div className="border-border rounded-sm border border-dashed p-12 text-center">
          <p className="text-muted-foreground">New courses coming soon.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={`/courses/${course.slug}`}
              className="border-border bg-card hover:border-primary block rounded-sm border p-5 transition-colors"
            >
              <span className="bg-secondary text-secondary-foreground inline-block rounded-sm px-2 py-0.5 text-xs">
                {TYPE_LABEL[course.type] ?? course.type}
              </span>
              <h2 className="mt-3 font-semibold">{course.title}</h2>
              {course.outcomes[0] && (
                <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">{course.outcomes[0]}</p>
              )}
              <p className="mt-3 font-medium">
                {course.currency} {course.price_amount.toLocaleString()}
              </p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
