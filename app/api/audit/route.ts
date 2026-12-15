import { NextResponse } from "next/server";
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Schema,
} from "@google/genai";
import { ZodError } from "zod";
import {
  AUDIT_CATEGORIES,
  AUDIT_SEVERITIES,
  ALLOWED_MIME_TYPES,
  AuditReportSchema,
  MAX_FILE_SIZE_BYTES,
  isAllowedMimeType,
} from "@/lib/schema";

const DEFAULT_MODEL_CANDIDATES = [
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.7-flash",
] as const;

const PER_MODEL_TIMEOUT_MS = 25_000;

const AUDIT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  description: "WCAG 2.1 AA accessibility and UX review for a UI screenshot.",
  required: ["overallScore", "summary", "issues", "improvedHtml"],
  propertyOrdering: ["overallScore", "summary", "issues", "improvedHtml"],
  properties: {
    overallScore: {
      type: Type.INTEGER,
      description: "Score from 0 to 100 based on accessibility and UX quality.",
      minimum: 0,
      maximum: 100,
    },
    summary: {
      type: Type.STRING,
      description:
        "Two plain-spoken sentences summarizing what works and what needs fixing.",
    },
    issues: {
      type: Type.ARRAY,
      description:
        "1 to 8 real, verified issues spotted in the screenshot (fewer if the UI is already strong).",
      minItems: "1",
      maxItems: "8",
      items: {
        type: Type.OBJECT,
        required: [
          "category",
          "severity",
          "targetComponent",
          "title",
          "description",
          "beforeCode",
          "tailwindFix",
        ],
        propertyOrdering: [
          "category",
          "severity",
          "targetComponent",
          "title",
          "description",
          "beforeCode",
          "tailwindFix",
        ],
        properties: {
          category: {
            type: Type.STRING,
            format: "enum",
            enum: [...AUDIT_CATEGORIES],
            description: "Area of the issue.",
          },
          severity: {
            type: Type.STRING,
            format: "enum",
            enum: [...AUDIT_SEVERITIES],
            description: "How urgent the fix is.",
          },
          targetComponent: {
            type: Type.STRING,
            description:
              "Short name of the exact UI component affected (e.g. 'Header Logo', 'Utility Strip', 'Hero Subtitle', 'Dropzone Card', 'Sample Card').",
          },
          title: {
            type: Type.STRING,
            description: "Short, direct title naming the affected UI part.",
          },
          description: {
            type: Type.STRING,
            description:
              "Plain explanation of what changed on this component and why it helps usability or WCAG 2.1 AA.",
          },
          beforeCode: {
            type: Type.STRING,
            description:
              "The original HTML + Tailwind snippet or classes for this component before the fix (observed from the screenshot).",
          },
          tailwindFix: {
            type: Type.STRING,
            description:
              "The updated HTML + Tailwind snippet or classes for this component after applying the fix.",
          },
        },
      },
    },
    improvedHtml: {
      type: Type.STRING,
      description:
        "Self-contained HTML + Tailwind CSS recreation of the UI in the screenshot with all recommended fixes applied (inner markup only, no <html>, <head>, <body>, or <script> tags).",
    },
  },
};

const AUDITOR_INSTRUCTIONS = `You are a Principal Product Designer and WCAG 2.1 AA Accessibility Engineer reviewing a UI screenshot.

Write like a senior teammate leaving a practical, fair design/code review: direct, specific, and plain English.

Audit methodology & honest calibration:
1. Do NOT invent false defects on already-accessible designs. Dark grays/zincs like #18181B, #27272A, #3F3F46, or #52525B on white/#FAFAFA easily exceed 4.5:1 contrast—do NOT falsely flag them as low contrast. Only flag contrast when text, borders, or controls are genuinely faint (e.g., #A1A1AA, #D4D4D8, #CBD5E1, pale pastels on light backgrounds).
2. Score fairly:
   - 88–96: Strong, cohesive UI with good contrast, spacing, and hierarchy; only minor polish or keyboard/ARIA edge cases (return 1–3 high-leverage suggestions).
   - 65–87: Solid foundation with a few real contrast, typography, focus-ring, or labeling gaps (return 3–6 issues).
   - Below 65: Significant WCAG failures, cramped/unbalanced layout, or illegible copy (return 4–8 issues).
3. Check four areas:
   - Contrast: >= 4.5:1 normal text, >= 3:1 large text and interactive UI borders/icons.
   - Accessibility: real <label> elements (not placeholder-only inputs), non-color error/status indicators, focus-visible rings, and >= 24x24px (ideally 36–44px) hit targets.
   - Layout & Balance: alignment, consistent spacing, equal-height grid cards, no clipping/overflow.
   - Typography: readable body sizes (>= 13px–14px), clear heading/label hierarchy.
4. Keep "summary" to 2 short, honest sentences acknowledging what works well and what actually needs attention.
5. Break fixes down component by component: for each issue, provide "targetComponent", "beforeCode" (exact pre-fix HTML/Tailwind for that component), and "tailwindFix" (exact post-fix HTML/Tailwind) so the user can clearly see line-by-line what changed and decide whether to keep or skip it.

Rules for "improvedHtml" (High-Fidelity Design-Preserving Remediation):
- NEVER strip away the UI's visual craft, surface shading, textures, card subtitles, action footers, borders, shadows, or multi-tone background contrast (e.g., #FAFAFA page canvas + #FFFFFF elevated cards + #F4F4F5 / bg-zinc-100 utility strips/bars + dot-grid textures using Tailwind arbitrary classes like bg-[radial-gradient(#d4d4d8_1px,transparent_1px)] [background-size:20px_20px]). Never flatten a light-gray utility strip or header bar into bg-white.
- Preserve every logo, brand icon shape, badge color, and exact visible text/numbers verbatim from the screenshot (never alter or guess different numbers/text on untouched badges, headers, or buttons).
- NEVER make unrequested changes in "improvedHtml": every single change (whether shade, border, typography, logo/icon, or focus state) MUST map 1-to-1 to an entry in "issues". Keep every untouched component identical to the screenshot.
- NEVER omit text lines, descriptions, card footers, badges, or sections that exist in the screenshot. Reconstruct the COMPLETE visible web/app page from header to footer (ignoring OS/browser window chrome like Chrome tabs/address bar).
- Preserve typography personality: if the screenshot uses a serif display headline, use font-serif (or Fraunces) on the headline while keeping clean sans-serif body text and monospace tags.
- Keep full-bleed headers/footers edge-to-edge (no extra outer padding around full-width navbars), and do NOT alter untouched elements like <header>, single-line <h1> headings (keep wide enough like max-w-3xl so headings stay on 1 line if single-line in the screenshot), or add unrequested shadows (like shadow-sm on flat headers).
- For live toggling in the browser, tag EVERY element modified for issue index i (0-based matching the issues array: 0, 1, 2...) with data-fix-id="i" and data-before-class="<exact pre-fix Tailwind classes before issue i>" (or data-fix-added="i" if you added a new element like a <label> or skip link, and data-before-text="<original text>" if text changed). If multiple issues touch the same element, use data-fix-ids="0,1" with data-before-class="<original classes>".
- Output clean HTML + Tailwind CSS (body inner markup only: no <html>, <head>, <body>, <script>, or external image URLs).`;

function extractReadableErrorMessage(raw: string): string {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      "error" in parsed &&
      parsed.error &&
      typeof parsed.error === "object" &&
      "message" in parsed.error &&
      typeof parsed.error.message === "string"
    ) {
      return parsed.error.message;
    }
  } catch {
    // Raw message is plain text
  }
  return raw;
}

function isRetryableModelError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "TimeoutError" || error.name === "AbortError") {
    return true;
  }

  const lower = extractReadableErrorMessage(error.message).toLowerCase();
  return (
    lower.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit") ||
    lower.includes("404") ||
    lower.includes("not_found") ||
    lower.includes("no longer available") ||
    lower.includes("timed out")
  );
}

function mapApiError(error: unknown): { status: number; message: string } {
  if (error instanceof ZodError) {
    return {
      status: 502,
      message:
        "The model response didn't match the expected format. Try running the check again.",
    };
  }

  if (error instanceof SyntaxError) {
    return {
      status: 502,
      message:
        "Received invalid JSON from the model. Please try running the check again.",
    };
  }

  const raw =
    error instanceof Error
      ? error.message
      : "Something went wrong during the audit.";
  const readable = extractReadableErrorMessage(raw);
  const lower = readable.toLowerCase();

  if (
    lower.includes("429") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted")
  ) {
    return {
      status: 429,
      message:
        "Gemini rate limit or quota reached across fallback models. Wait a few seconds and try again.",
    };
  }

  if (
    lower.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded")
  ) {
    return {
      status: 503,
      message:
        "Gemini servers are briefly busy right now. Please try again in a few seconds.",
    };
  }

  if (
    lower.includes("api_key") ||
    lower.includes("api key") ||
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("permission")
  ) {
    return {
      status: 401,
      message:
        "Your Gemini API key was rejected. Double-check GEMINI_API_KEY in .env.local and restart the dev server.",
    };
  }

  if (lower.includes("not_found") || lower.includes("no longer available")) {
    return {
      status: 502,
      message: `Configured Gemini model is unavailable: ${readable}`,
    };
  }

  return {
    status: 500,
    message: readable || "Could not finish the UI audit.",
  };
}

function getModelQueue(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  if (!configured) return [...DEFAULT_MODEL_CANDIDATES];
  return [
    configured,
    ...DEFAULT_MODEL_CANDIDATES.filter((m) => m !== configured),
  ];
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_api_key_here") {
    return NextResponse.json(
      {
        error:
          "Missing GEMINI_API_KEY. Put your key in .env.local (not .env.example) and restart the dev server.",
      },
      { status: 500 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data with an image file." },
      { status: 400 },
    );
  }

  const imageFile = formData.get("image");
  if (!(imageFile instanceof File) || imageFile.size === 0) {
    return NextResponse.json(
      { error: "No image was uploaded. Attach a screenshot under 'image'." },
      { status: 400 },
    );
  }

  if (!isAllowedMimeType(imageFile.type)) {
    return NextResponse.json(
      {
        error: `Unsupported file type (${imageFile.type || "unknown"}). Use ${ALLOWED_MIME_TYPES.join(", ")}.`,
      },
      { status: 400 },
    );
  }

  if (imageFile.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: "Image is over the 4 MB limit. Try a smaller screenshot." },
      { status: 413 },
    );
  }

  try {
    const buffer = await imageFile.arrayBuffer();
    const base64Image = Buffer.from(buffer).toString("base64");
    const ai = new GoogleGenAI({ apiKey });
    const modelsToTry = getModelQueue();

    let lastError: unknown = null;

    for (let i = 0; i < modelsToTry.length; i += 1) {
      const model = modelsToTry[i];
      const hasFallback = i < modelsToTry.length - 1;
      const supportsMinimalThinking = !model.includes("flash-lite");

      try {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType: imageFile.type,
                    data: base64Image,
                  },
                },
                {
                  text: "Review this UI screenshot fairly against WCAG 2.1 AA. Only flag genuine issues (do not invent contrast problems on dark readable text). Return 1 to 8 findings and improvedHtml preserving every section, surface shade, card detail, and typography style while applying only the real fixes.",
                },
              ],
            },
          ],
          config: {
            systemInstruction: AUDITOR_INSTRUCTIONS,
            responseMimeType: "application/json",
            responseSchema: AUDIT_RESPONSE_SCHEMA,
            temperature: 0.2,
            abortSignal: AbortSignal.timeout(PER_MODEL_TIMEOUT_MS),
            ...(supportsMinimalThinking
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } }
              : {}),
          },
        });

        const text = response.text?.trim();
        if (!text) {
          throw new Error(`Model ${model} returned an empty response.`);
        }

        const parsed: unknown = JSON.parse(text);
        const report = AuditReportSchema.parse(parsed);
        return NextResponse.json(report, { status: 200 });
      } catch (err: unknown) {
        lastError = err;
        if (hasFallback && isRetryableModelError(err)) {
          continue;
        }
        throw err;
      }
    }

    throw lastError ?? new Error("All Gemini models failed.");
  } catch (error: unknown) {
    const { status, message } = mapApiError(error);
    return NextResponse.json({ error: message }, { status });
  }
}
