import { z } from "zod";

export const LangCode = z.enum(["ta-IN", "hi-IN", "en-IN"]);
export type LangCode = z.infer<typeof LangCode>;

export const ParseResultSchema = z.object({
  type: z.enum(["FOLLOWUP", "TASK", "MEMORY"]),
  direction: z.enum(["OWED_TO_ME", "I_OWE"]).nullable(),
  person_name: z.string().nullable(),
  person_aliases: z.array(z.string()),
  amount_inr: z.number().nullable(),
  due_text: z.string().nullable(),
  title: z.string(),
  confidence: z.number().min(0).max(1),
  needs_clarification: z.boolean(),
  clarification_question: z.string().nullable(),
});
export type ParseResult = z.infer<typeof ParseResultSchema>;

export const ParseRequestSchema = z.object({
  transcript: z.string().min(1, "transcript must not be empty"),
  language: LangCode.optional(),
});
export type ParseRequest = z.infer<typeof ParseRequestSchema>;

export const SaveEntrySchema = z.object({
  parseResult: ParseResultSchema,
  transcript: z.string().min(1),
  language: LangCode,
  source: z.enum(["VOICE", "SAMPLE", "TYPED"]),
  resolvedDueDate: z.string().date().nullable(),
  userId: z.string().optional(),
});
export type SaveEntry = z.infer<typeof SaveEntrySchema>;

export const AskRequestSchema = z.object({
  question: z.string().min(1),
  language: LangCode.optional(),
});
export type AskRequest = z.infer<typeof AskRequestSchema>;

export const AskFiltersSchema = z.object({
  person: z.string().nullable(),
  direction: z.enum(["OWED_TO_ME", "I_OWE"]).nullable(),
  status: z.enum(["PENDING", "DONE", "SNOOZED"]).nullable(),
  dateRange: z
    .object({
      from: z.string().date().nullable(),
      to: z.string().date().nullable(),
    })
    .nullable(),
  keywords: z.array(z.string()),
});
export type AskFilters = z.infer<typeof AskFiltersSchema>;

export const EntryQuerySchema = z.object({
  type: z.enum(["FOLLOWUP", "TASK", "MEMORY"]).optional(),
  status: z.enum(["PENDING", "DONE", "SNOOZED"]).optional(),
  person: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  q: z.string().optional(),
});
export type EntryQuery = z.infer<typeof EntryQuerySchema>;

export function apiError(code: string, message: string) {
  return { error: { code, message } };
}
