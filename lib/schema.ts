import { z } from "zod";

export const AUDIT_CATEGORIES = [
  "Accessibility",
  "Contrast",
  "Layout",
  "Typography",
] as const;

export const AUDIT_SEVERITIES = [
  "Critical",
  "Warning",
  "Suggestion",
] as const;

export const ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;

export const AuditCategorySchema = z.enum(AUDIT_CATEGORIES);
export const AuditSeveritySchema = z.enum(AUDIT_SEVERITIES);

export const AuditIssueSchema = z.object({
  category: AuditCategorySchema,
  severity: AuditSeveritySchema,
  targetComponent: z.string().trim().min(1).optional(),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  beforeCode: z.string().trim().min(1).optional(),
  tailwindFix: z.string().trim().min(1),
});

export const AuditReportSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  summary: z.string().trim().min(1),
  issues: z.array(AuditIssueSchema).min(1),
  // Optional so previously saved localStorage history entries remain valid
  improvedHtml: z.string().trim().min(1).optional(),
});

export type AuditCategory = z.infer<typeof AuditCategorySchema>;
export type AuditSeverity = z.infer<typeof AuditSeveritySchema>;
export type AuditIssue = z.infer<typeof AuditIssueSchema>;
export type AuditReport = z.infer<typeof AuditReportSchema>;

export function isAllowedMimeType(mime: string): mime is AllowedMimeType {
  return (ALLOWED_MIME_TYPES as readonly string[]).includes(mime);
}
