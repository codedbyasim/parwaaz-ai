import { z } from "zod";

export const demoBodySchema = z.object({
  demo: z.enum(["fatima", "hassan"]),
}).strict();

export const ttsBodySchema = z.object({
  text: z.string().trim().min(1).max(4500),
  lang: z.enum(["ur", "en"]).optional(),
}).strict();

export const auditIdSchema = z.string().regex(/^pw_[a-f0-9]{64}$/);
