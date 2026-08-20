import { z } from "zod";

export const courseTypeSchema = z.enum(["live_cohort", "recorded", "text_based", "mixed"]);
export const courseStatusSchema = z.enum(["draft", "active", "archived", "deactivated"]);

export const createCourseSchema = z.object({
  title: z.string().min(3, "At least 3 characters"),
  slug: z
    .string()
    .min(3)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers, and hyphens only"),
  description: z.string().optional(),
  type: courseTypeSchema,
  priceAmount: z.coerce.number().min(0),
  outcomes: z.string().optional(), // one per line, split at the server boundary
});
export type CreateCourseInput = z.infer<typeof createCourseSchema>;
