"use client";

import { useTransition } from "react";
import { setCourseStatusAction } from "./actions";

const NEXT_ACTIONS: Record<string, { label: string; status: string }[]> = {
  draft: [{ label: "Publish", status: "active" }],
  active: [
    { label: "Archive", status: "archived" },
    { label: "Deactivate", status: "deactivated" },
  ],
  archived: [{ label: "Republish", status: "active" }],
  deactivated: [{ label: "Reactivate", status: "active" }],
};

export function CourseStatusActions({ courseId, status }: { courseId: string; status: string }) {
  const [isPending, startTransition] = useTransition();
  const actions = NEXT_ACTIONS[status] ?? [];

  return (
    <div className="flex gap-2">
      {actions.map((action) => (
        <button
          key={action.status}
          disabled={isPending}
          onClick={() => startTransition(() => setCourseStatusAction(courseId, action.status))}
          className="text-primary text-xs font-medium disabled:opacity-50"
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
