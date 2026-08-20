import { z } from "zod";

// Mirrors content_blocks.payload's shape, discriminated by block_type
// (Backend Schema §3 / migration 0002's column comment). Validated at the
// app layer since the DB stores it as untyped jsonb.

export const videoBlockPayloadSchema = z.object({
  video_id: z.string().uuid(),
});

export const textBlockPayloadSchema = z.object({
  content_markdown: z.string().min(1),
});

export const fileBlockPayloadSchema = z.object({
  storage_path: z.string().min(1),
  file_name: z.string().min(1),
  mime_type: z.string().min(1),
});

export const assessmentBlockPayloadSchema = z.object({
  assessment_id: z.string().uuid(),
});

export const contentBlockTypeSchema = z.enum(["video", "text", "file", "assessment"]);
export type ContentBlockType = z.infer<typeof contentBlockTypeSchema>;

export function payloadSchemaForBlockType(blockType: ContentBlockType) {
  switch (blockType) {
    case "video":
      return videoBlockPayloadSchema;
    case "text":
      return textBlockPayloadSchema;
    case "file":
      return fileBlockPayloadSchema;
    case "assessment":
      return assessmentBlockPayloadSchema;
  }
}

export type VideoBlockPayload = z.infer<typeof videoBlockPayloadSchema>;
export type TextBlockPayload = z.infer<typeof textBlockPayloadSchema>;
export type FileBlockPayload = z.infer<typeof fileBlockPayloadSchema>;
export type AssessmentBlockPayload = z.infer<typeof assessmentBlockPayloadSchema>;
