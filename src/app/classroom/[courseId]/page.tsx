import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Lock, PlayCircle } from "lucide-react";
import { getCurrentProfile } from "@/lib/auth";
import { getClassroomCourse, isLessonUnlocked } from "@/db/queries/classroom";

export default async function CourseHomePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const profile = await getCurrentProfile();
  if (!profile) notFound();

  const course = await getClassroomCourse(courseId, profile.id);
  if (!course) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-xl font-semibold">{course.title}</h1>
      <div className="mt-2 flex items-center gap-2">
        <div className="bg-secondary h-2 flex-1 overflow-hidden rounded-full">
          <div
            className="bg-primary h-full rounded-full transition-all"
            style={{ width: `${course.completion_percent}%` }}
          />
        </div>
        <span className="text-muted-foreground text-xs">{course.completion_percent}% complete</span>
      </div>

      <div className="mt-8 space-y-6">
        {course.modules.map((module) => (
          <div key={module.id}>
            <h2 className="font-semibold">{module.title}</h2>
            {module.submodules.map((submodule) => (
              <div key={submodule.id} className="mt-2 ml-2">
                <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  {submodule.title}
                </p>
                <ul className="mt-1 space-y-1">
                  {submodule.lessons.map((lesson) => {
                    const unlocked = lesson.is_preview || isLessonUnlocked(lesson, course.enrolled_at);
                    const isComplete = lesson.total_blocks > 0 && lesson.completed_blocks === lesson.total_blocks;
                    return (
                      <li key={lesson.id}>
                        {unlocked ? (
                          <Link
                            href={`/classroom/${courseId}/lessons/${lesson.id}`}
                            className="border-border hover:border-primary flex items-center gap-2 rounded-sm border px-3 py-2 text-sm"
                          >
                            {isComplete ? (
                              <CheckCircle2 className="text-success h-4 w-4 shrink-0" />
                            ) : (
                              <PlayCircle className="text-muted-foreground h-4 w-4 shrink-0" />
                            )}
                            <span>{lesson.title}</span>
                            <span className="text-muted-foreground ml-auto text-xs">
                              {lesson.completed_blocks}/{lesson.total_blocks}
                            </span>
                          </Link>
                        ) : (
                          <div className="border-border text-muted-foreground flex items-center gap-2 rounded-sm border border-dashed px-3 py-2 text-sm">
                            <Lock className="h-4 w-4 shrink-0" />
                            <span>{lesson.title}</span>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
