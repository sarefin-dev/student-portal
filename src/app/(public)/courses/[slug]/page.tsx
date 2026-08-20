import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, PlayCircle } from "lucide-react";
import { getCourseBySlug } from "@/db/queries/courses";

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  return (
    <main className="mx-auto max-w-3xl p-8">
      <Link href="/" className="text-muted-foreground text-sm">
        &larr; Back to catalog
      </Link>

      <h1 className="mt-4 text-2xl font-semibold">{course.title}</h1>
      {course.description && <p className="text-muted-foreground mt-2">{course.description}</p>}

      {course.outcomes.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold tracking-wide uppercase">Learning outcomes</h2>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
            {course.outcomes.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-sm font-semibold tracking-wide uppercase">Syllabus</h2>
        <div className="mt-2 space-y-4">
          {course.modules.length === 0 && (
            <p className="text-muted-foreground text-sm">Content coming soon.</p>
          )}
          {course.modules.map((module) => (
            <div key={module.id}>
              <h3 className="font-medium">{module.title}</h3>
              {module.submodules.map((submodule) => (
                <div key={submodule.id} className="mt-2 ml-2">
                  <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    {submodule.title}
                  </p>
                  <ul className="mt-1 space-y-1">
                    {submodule.lessons.map((lesson) => (
                      <li
                        key={lesson.id}
                        className="border-border flex items-center gap-2 rounded-sm border px-3 py-2 text-sm"
                      >
                        {lesson.is_preview ? (
                          <PlayCircle className="text-primary h-4 w-4 shrink-0" />
                        ) : (
                          <Lock className="text-muted-foreground h-4 w-4 shrink-0" />
                        )}
                        <span className={lesson.is_preview ? "" : "text-muted-foreground"}>
                          {lesson.title}
                        </span>
                        {lesson.is_preview && (
                          <span className="text-primary ml-auto text-xs font-medium">Free preview</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <div className="bg-card border-border sticky bottom-6 mt-8 flex items-center justify-between rounded-sm border p-4 shadow-sm">
        <p className="text-lg font-semibold">
          {course.currency} {course.price_amount.toLocaleString()}
        </p>
        <Link
          href={`/checkout/${course.id}`}
          className="bg-primary text-primary-foreground rounded-sm px-4 py-2 text-sm font-medium"
        >
          Enroll
        </Link>
      </div>
    </main>
  );
}
