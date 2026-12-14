import { NextResponse } from "next/server";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { ZodError } from "zod";
import {
  AUDIT_CATEGORIES,
  AUDIT_SEVERITIES,
  ALLOWED_MIME_TYPES,
  AuditReportSchema,
  MAX_FILE_SIZE_BYTES,
  isAllowedMimeType,
} from "@/lib/schema";

const AUDIT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  description: "WCAG 2.1 AA accessibility and UX review for a UI screenshot.",
  required: ["overallScore", "summary", "issues"],
  propertyOrdering: ["overallScore", "summary", "issues"],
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
      description: "Between 4 and 8 concrete issues spotted in the screenshot.",
      minItems: "4",
      maxItems: "8",
      items: {
        type: Type.OBJECT,
        required: [
          "category",
          "severity",
          "title",
          "description",
          "tailwindFix",
        ],
        propertyOrdering: [
          "category",
          "severity",
          "title",
          "description",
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
          title: {
            type: Type.STRING,
            description: "Short, direct title naming the affected UI part.",
          },
          description: {
            type: Type.STRING,
            description:
              "Plain explanation of the problem in the screenshot and why it hurts usability or WCAG 2.1 AA.",
          },
          tailwindFix: {
            type: Type.STRING,
            description:
              "Copy-pasteable Tailwind CSS classes or a brief HTML + Tailwind snippet to fix it.",
          },
        },
      },
    },
  },
};

const AUDITOR_INSTRUCTIONS = `You are a senior frontend engineer and accessibility reviewer checking a UI screenshot against WCAG 2.1 AA.

Write like a teammate leaving a helpful design/code review: direct, specific, and plain English. Avoid buzzwords or filler.

What to check:
- Contrast: text and controls against their background (4.5:1 for normal text, 3:1 for large text and UI boundaries).
- Accessibility: real labels instead of placeholder-only inputs, clear focus/error states that don't rely on color alone, comfortable tap targets (at least 24x24px, ideally 44x44px), and clear button/link labels.
- Layout: spacing, grouping, visual hierarchy, and cramped or clipped content.
- Typography: legible body sizes (flag anything under 12px), clear hierarchy between headings and labels, and readable line lengths.

Output guidelines:
- List 4 to 8 real issues you can actually see in this screenshot.
- Keep "summary" to 2 short, practical sentences.
- Make every "tailwindFix" realistic Tailwind classes or a short HTML + Tailwind snippet someone can drop straight into their component.`;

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
    // Raw message is plain text, return as-is
  }
  return raw;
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
    error instanceof Error ? error.message : "Something went wrong during the audit.";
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
        "Gemini rate limit or quota reached. Wait a few seconds and try again.",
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

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const ai = new GoogleGenAI({ apiKey });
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
              text: "Review this UI screenshot for WCAG 2.1 AA accessibility, contrast, layout, and typography issues. Return 4 to 8 concrete findings with Tailwind CSS fixes.",
            },
          ],
        },
      ],
      config: {
        systemInstruction: AUDITOR_INSTRUCTIONS,
        responseMimeType: "application/json",
        responseSchema: AUDIT_RESPONSE_SCHEMA,
        temperature: 0.2,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try again." },
        { status: 502 },
      );
    }

    const parsed: unknown = JSON.parse(text);
    const report = AuditReportSchema.parse(parsed);

    return NextResponse.json(report, { status: 200 });
  } catch (error: unknown) {
    const { status, message } = mapApiError(error);
    return NextResponse.json({ error: message }, { status });
  }
}
