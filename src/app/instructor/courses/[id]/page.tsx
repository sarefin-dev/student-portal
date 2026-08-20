import { notFound } from "next/navigation";
import { getCourseTreeForBuilder } from "@/db/queries/course-builder";
import { assertCanEditCourse } from "@/lib/course-authz";
import {
  addModuleAction,
  addSubmoduleAction,
  addLessonAction,
  addTextBlockAction,
  addVideoBlockAction,
} from "./actions";

export default async function CourseBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // An instructor not assigned to this course (or anyone else with a role
  // that clears the layout's role check) shouldn't see the builder UI --
  // even though a published course's structure is separately public via
  // /courses/[slug], the edit affordances themselves are not.
  try {
    await assertCanEditCourse(id);
  } catch {
    notFound();
  }

  const course = await getCourseTreeForBuilder(id);
  if (!course) notFound();

  const addModule = addModuleAction.bind(null, course.id);

  return (
    <div>
      <h1 className="text-xl font-semibold">{course.title}</h1>
      <p className="text-muted-foreground text-sm">Course builder</p>

      <div className="mt-6 space-y-6">
        {course.modules.length === 0 && (
          <p className="text-muted-foreground text-sm">Add your first module to get started.</p>
        )}
        {course.modules.map((module) => (
          <div key={module.id} className="border-border rounded-sm border p-4">
            <h2 className="font-semibold">{module.title}</h2>

            <div className="mt-3 space-y-3 pl-4">
              {module.submodules.map((submodule) => (
                <div key={submodule.id} className="border-border border-l-2 pl-4">
                  <h3 className="text-muted-foreground text-sm font-medium tracking-wide uppercase">
                    {submodule.title}
                  </h3>

                  <div className="mt-2 space-y-2">
                    {submodule.lessons.map((lesson) => (
                      <div key={lesson.id} className="bg-secondary/40 rounded-sm p-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{lesson.title}</span>
                          {lesson.is_preview && (
                            <span className="text-primary text-xs font-medium">Free preview</span>
                          )}
                        </div>

                        <ul className="mt-2 space-y-1">
                          {lesson.content_blocks.map((block) => (
                            <li key={block.id} className="text-muted-foreground text-xs">
                              [{block.block_type}]{" "}
                              {block.block_type === "text"
                                ? String(block.payload.content_markdown).slice(0, 60)
                                : block.block_type === "video"
                                  ? `video_id: ${block.payload.video_id}`
                                  : ""}
                            </li>
                          ))}
                        </ul>

                        <details className="mt-2">
                          <summary className="text-primary cursor-pointer text-xs font-medium">
                            + Add text block
                          </summary>
                          <form
                            action={addTextBlockAction.bind(null, course.id, lesson.id)}
                            className="mt-2"
                          >
                            <textarea
                              name="contentMarkdown"
                              rows={2}
                              required
                              className="border-input w-full rounded-sm border bg-transparent px-2 py-1 text-xs"
                              placeholder="Markdown content"
                            />
                            <button
                              type="submit"
                              className="bg-primary text-primary-foreground mt-1 rounded-sm px-2 py-1 text-xs"
                            >
                              Add
                            </button>
                          </form>
                        </details>

                        <details className="mt-1">
                          <summary className="text-primary cursor-pointer text-xs font-medium">
                            + Add video block
                          </summary>
                          <form
                            action={addVideoBlockAction.bind(null, course.id, lesson.id)}
                            className="mt-2"
                          >
                            <input
                              type="file"
                              name="video"
                              accept="video/*"
                              required
                              className="text-xs"
                            />
                            <button
                              type="submit"
                              className="bg-primary text-primary-foreground mt-1 block rounded-sm px-2 py-1 text-xs"
                            >
                              Upload
                            </button>
                          </form>
                        </details>
                      </div>
                    ))}

                    <details>
                      <summary className="text-primary cursor-pointer text-xs font-medium">
                        + Add lesson
                      </summary>
                      <form
                        action={addLessonAction.bind(null, course.id, submodule.id)}
                        className="mt-2 space-y-1"
                      >
                        <input
                          name="title"
                          required
                          placeholder="Lesson title"
                          className="border-input w-full rounded-sm border bg-transparent px-2 py-1 text-xs"
                        />
                        <label className="flex items-center gap-1 text-xs">
                          <input type="checkbox" name="isPreview" /> Free preview
                        </label>
                        <button
                          type="submit"
                          className="bg-primary text-primary-foreground rounded-sm px-2 py-1 text-xs"
                        >
                          Add
                        </button>
                      </form>
                    </details>
                  </div>
                </div>
              ))}

              <details>
                <summary className="text-primary cursor-pointer text-xs font-medium">
                  + Add submodule
                </summary>
                <form
                  action={addSubmoduleAction.bind(null, course.id, module.id)}
                  className="mt-2 space-y-1"
                >
                  <input
                    name="title"
                    required
                    placeholder="Submodule title"
                    className="border-input w-full rounded-sm border bg-transparent px-2 py-1 text-xs"
                  />
                  <button
                    type="submit"
                    className="bg-primary text-primary-foreground rounded-sm px-2 py-1 text-xs"
                  >
                    Add
                  </button>
                </form>
              </details>
            </div>
          </div>
        ))}

        <details>
          <summary className="text-primary cursor-pointer text-sm font-medium">
            + Add module
          </summary>
          <form action={addModule} className="mt-2 flex gap-2">
            <input
              name="title"
              required
              placeholder="Module title"
              className="border-input w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="bg-primary text-primary-foreground rounded-sm px-4 py-2 text-sm font-medium"
            >
              Add
            </button>
          </form>
        </details>
      </div>
    </div>
  );
}
