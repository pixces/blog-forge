import * as z from "zod/v4";

export const deskStatus = z.enum([
  "planning",
  "drafting",
  "editing",
  "awaiting_confirmation",
  "confirmed",
]);

export const deskStateSchema = z.object({
  topic: z.string(),
  audience: z.string(),
  angle: z.string(),
  length: z.string(),
  status: deskStatus,
  research: z.string(),
  outline: z.string(),
  draft: z.string(),
  review: z.string(),
  revisionRound: z.number().int().min(0),
  editorReady: z.boolean(),
  confirmed: z.boolean(),
});

export type DeskState = z.infer<typeof deskStateSchema>;

export function deskKey(sessionId: string): string {
  return `desk:${sessionId}`;
}

export function isDeskState(value: unknown): value is DeskState {
  return deskStateSchema.safeParse(value).success;
}
