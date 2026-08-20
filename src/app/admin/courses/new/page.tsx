import { getInstructors } from "@/db/queries/admin-courses";
import { createCourseAction } from "../actions";

export default async function NewCoursePage() {
  const instructors = await getInstructors();

  return (
    <div className="max-w-lg">
      <h1 className="text-xl font-semibold">Create course</h1>
      <form action={createCourseAction} className="mt-6 space-y-4">
        <div>
          <label htmlFor="title" className="text-sm font-medium">
            Title
          </label>
          <input
            id="title"
            name="title"
            required
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="slug" className="text-sm font-medium">
            Slug
          </label>
          <input
            id="slug"
            name="slug"
            required
            placeholder="foundations-of-web-dev"
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="description" className="text-sm font-medium">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="type" className="text-sm font-medium">
            Type
          </label>
          <select
            id="type"
            name="type"
            required
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          >
            <option value="live_cohort">Live Cohort</option>
            <option value="recorded">Recorded</option>
            <option value="text_based">Text-based</option>
            <option value="mixed">Mixed</option>
          </select>
        </div>
        <div>
          <label htmlFor="priceAmount" className="text-sm font-medium">
            Price (BDT)
          </label>
          <input
            id="priceAmount"
            name="priceAmount"
            type="number"
            min="0"
            step="0.01"
            required
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="outcomes" className="text-sm font-medium">
            Learning outcomes (one per line)
          </label>
          <textarea
            id="outcomes"
            name="outcomes"
            rows={3}
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="instructorId" className="text-sm font-medium">
            Instructor
          </label>
          <select
            id="instructorId"
            name="instructorId"
            required
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          >
            <option value="">Select an instructor</option>
            {instructors.map((i) => (
              <option key={i.id} value={i.id}>
                {i.full_name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="bg-primary text-primary-foreground rounded-sm px-4 py-2 text-sm font-medium"
        >
          Create course
        </button>
      </form>
    </div>
  );
}
