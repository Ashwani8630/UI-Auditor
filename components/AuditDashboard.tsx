"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  Info,
  Maximize2,
  RotateCcw,
  X,
} from "lucide-react";
import {
  AUDIT_SEVERITIES,
  type AuditIssue,
  type AuditReport,
  type AuditSeverity,
} from "@/lib/schema";

interface AuditDashboardProps {
  report: AuditReport;
  fileName: string;
  previewUrl: string | null;
  onReset: () => void;
}

type SeverityFilter = "All" | AuditSeverity;

const SEVERITY_STYLES: Record<
  AuditSeverity,
  {
    badge: string;
    icon: typeof AlertOctagon;
    label: string;
  }
> = {
  Critical: {
    badge: "border-red-200 bg-red-50 text-red-700",
    icon: AlertOctagon,
    label: "Critical",
  },
  Warning: {
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    icon: AlertTriangle,
    label: "Warning",
  },
  Suggestion: {
    badge: "border-sky-200 bg-sky-50 text-sky-800",
    icon: Info,
    label: "Suggestion",
  },
};

function getScoreTheme(score: number): {
  stroke: string;
  text: string;
  pill: string;
  label: string;
} {
  if (score < 50) {
    return {
      stroke: "#dc2626",
      text: "text-red-700",
      pill: "border-red-200 bg-red-50 text-red-700",
      label: "Needs Urgent Fixes",
    };
  }
  if (score < 80) {
    return {
      stroke: "#d97706",
      text: "text-amber-700",
      pill: "border-amber-200 bg-amber-50 text-amber-800",
      label: "Needs Work",
    };
  }
  return {
    stroke: "#059669",
    text: "text-emerald-700",
    pill: "border-emerald-200 bg-emerald-50 text-emerald-800",
    label: "Looks Solid",
  };
}

// Fallback for environments where navigator.clipboard is unavailable
function legacyCopyToClipboard(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.cssText =
    "position:fixed;inset-block-start:0;opacity:0;pointer-events:none;";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand("copy");
  } finally {
    textarea.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

function buildMarkdownReport(report: AuditReport, fileName: string): string {
  const counts = report.issues.reduce<Record<AuditSeverity, number>>(
    (acc, item) => {
      acc[item.severity] += 1;
      return acc;
    },
    { Critical: 0, Warning: 0, Suggestion: 0 },
  );

  const lines: string[] = [
    `# UI Audit: ${fileName}`,
    "",
    `**Score:** ${report.overallScore}/100`,
    `**Counts:** ${counts.Critical} Critical · ${counts.Warning} Warning · ${counts.Suggestion} Suggestion`,
    "",
    "## Summary",
    report.summary,
    "",
    `## Findings (${report.issues.length})`,
    "",
  ];

  report.issues.forEach((issue, index) => {
    lines.push(
      `### ${index + 1}. [${issue.severity}] ${issue.title}`,
      `**Category:** ${issue.category}`,
      "",
      issue.description,
      "",
      "**Tailwind Fix:**",
      "```html",
      issue.tailwindFix,
      "```",
      "",
    );
  });

  return lines.join("\n");
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface CopyCodeBlockProps {
  code: string;
  issueTitle: string;
}

function CopyCodeBlock({ code, issueTitle }: CopyCodeBlockProps) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const [liveMessage, setLiveMessage] = useState("");
  const lastAnnouncedRef = useRef("");
  const timerRef = useRef<number | null>(null);
  const labelId = useId();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      ok = legacyCopyToClipboard(code);
    }

    setCopyState(ok ? "copied" : "failed");

    // Append a non-breaking space on repeated copies so screen readers re-announce
    let announcement = ok ? "Copied Tailwind fix" : "Copy failed";
    if (announcement === lastAnnouncedRef.current) {
      announcement += "\u00A0";
    }
    lastAnnouncedRef.current = announcement;
    setLiveMessage(announcement);

    timerRef.current = window.setTimeout(() => {
      setCopyState("idle");
      setLiveMessage("");
    }, 2000);
  }

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/80 px-3.5 py-2">
        <span
          id={labelId}
          className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-zinc-300"
        >
          <FileCode2 className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          Tailwind Fix
        </span>

        <div className="flex items-center gap-2">
          <span role="status" aria-live="polite" className="sr-only">
            {liveMessage}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy Tailwind fix for ${issueTitle}`}
            className={`inline-flex min-h-[30px] min-w-[30px] cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              copyState === "copied"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : copyState === "failed"
                  ? "border-red-500/40 bg-red-500/15 text-red-300"
                  : "border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            }`}
          >
            {copyState === "copied" ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : copyState === "failed" ? (
              <span>Copy failed</span>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <pre
        role="region"
        aria-labelledby={labelId}
        tabIndex={0}
        className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-zinc-100 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-zinc-400"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function AuditDashboard({
  report,
  fileName,
  previewUrl,
  onReset,
}: AuditDashboardProps) {
  const [activeFilter, setActiveFilter] = useState<SeverityFilter>("All");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();

  const scoreTheme = getScoreTheme(report.overallScore);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference - (report.overallScore / 100) * circumference;

  const severityCounts = useMemo(() => {
    return report.issues.reduce<Record<AuditSeverity, number>>(
      (acc, issue) => {
        acc[issue.severity] += 1;
        return acc;
      },
      { Critical: 0, Warning: 0, Suggestion: 0 },
    );
  }, [report.issues]);

  const filteredIssues: AuditIssue[] = useMemo(() => {
    if (activeFilter === "All") return report.issues;
    return report.issues.filter((issue) => issue.severity === activeFilter);
  }, [activeFilter, report.issues]);

  const baseName = fileName.replace(/\.[^.]+$/, "") || "ui-audit";

  function handleExportMarkdown() {
    const md = buildMarkdownReport(report, fileName);
    triggerDownload(md, `${baseName}-audit.md`, "text/markdown;charset=utf-8");
  }

  function handleExportJson() {
    const json = JSON.stringify(report, null, 2);
    triggerDownload(
      json,
      `${baseName}-audit.json`,
      "application/json;charset=utf-8",
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Audit Report
          </p>
          <p className="truncate text-sm font-semibold text-zinc-900">
            {fileName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Export .md
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download .json
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Audit Another Screenshot
          </button>
        </div>
      </div>

      <section
        aria-labelledby="scorecard-heading"
        className="grid grid-cols-1 gap-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs lg:grid-cols-[auto_1fr_auto] lg:items-center"
      >
        <div className="flex items-center gap-5">
          <div
            role="img"
            aria-label={`Overall score: ${report.overallScore} out of 100 (${scoreTheme.label})`}
            className="relative flex h-28 w-28 shrink-0 items-center justify-center"
          >
            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="#e4e4e7"
                strokeWidth="8"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={scoreTheme.stroke}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`text-2xl font-bold tracking-tight ${scoreTheme.text}`}
              >
                {report.overallScore}
              </span>
              <span className="text-[11px] font-medium text-zinc-500">
                / 100
              </span>
            </div>
          </div>

          <div className="space-y-2 lg:hidden">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${scoreTheme.pill}`}
            >
              {scoreTheme.label}
            </span>
            <h2
              id="scorecard-heading"
              className="text-base font-semibold text-zinc-900"
            >
              Overview
            </h2>
          </div>
        </div>

        <div className="space-y-3">
          <div className="hidden items-center gap-2.5 lg:flex">
            <h2
              id="scorecard-heading"
              className="text-base font-semibold text-zinc-900"
            >
              Overview
            </h2>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${scoreTheme.pill}`}
            >
              {scoreTheme.label}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-zinc-700">
            {report.summary}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {AUDIT_SEVERITIES.map((severity) => {
              const style = SEVERITY_STYLES[severity];
              const Icon = style.icon;
              return (
                <span
                  key={severity}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${style.badge}`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{severityCounts[severity]}</span>
                  <span>{style.label}</span>
                </span>
              );
            })}
          </div>
        </div>

        {previewUrl && (
          <div className="flex flex-col items-start gap-2 lg:items-end">
            <button
              type="button"
              onClick={() => dialogRef.current?.showModal()}
              aria-label={`Open full preview of ${fileName}`}
              className="group relative cursor-pointer overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={`Screenshot thumbnail for ${fileName}`}
                className="h-24 w-40 object-cover object-top transition group-hover:opacity-90"
              />
              <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-md bg-zinc-900/80 px-2 py-0.5 text-[11px] font-medium text-white">
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                Zoom
              </span>
            </button>

            <dialog
              ref={dialogRef}
              aria-labelledby={dialogTitleId}
              className="m-auto max-h-[90vh] max-w-5xl rounded-2xl border border-zinc-200 bg-white p-0 shadow-2xl backdrop:bg-zinc-950/70"
            >
              <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
                <h3
                  id={dialogTitleId}
                  className="truncate text-sm font-semibold text-zinc-900"
                >
                  {fileName}
                </h3>
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  aria-label="Close preview"
                  className="inline-flex min-h-[32px] min-w-[32px] cursor-pointer items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="bg-zinc-100 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt={`Full preview of ${fileName}`}
                  className="mx-auto max-h-[75vh] w-auto rounded-lg object-contain"
                />
              </div>
            </dialog>
          </div>
        )}
      </section>

      <section aria-labelledby="issues-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2
            id="issues-heading"
            className="text-base font-semibold text-zinc-900"
          >
            Findings ({filteredIssues.length})
          </h2>

          <div
            role="group"
            aria-label="Filter findings by severity"
            className="flex flex-wrap items-center gap-2"
          >
            {(["All", ...AUDIT_SEVERITIES] as const).map((filter) => {
              const count =
                filter === "All"
                  ? report.issues.length
                  : severityCounts[filter];
              const isSelected = activeFilter === filter;

              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveFilter(filter)}
                  className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 ${
                    isSelected
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
                  }`}
                >
                  <span>{filter}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredIssues.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-zinc-900">
              No {activeFilter.toLowerCase()} issues found for this screen.
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter("All")}
              className="mt-3 inline-flex min-h-[34px] cursor-pointer items-center rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Show all findings
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredIssues.map((issue, index) => {
              const style = SEVERITY_STYLES[issue.severity];
              const Icon = style.icon;

              return (
                <article
                  key={`${issue.title}-${index}`}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs sm:p-6"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {style.label}
                    </span>
                    <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
                      {issue.category}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-zinc-900">
                    {issue.title}
                  </h3>

                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-700">
                    {issue.description}
                  </p>

                  <CopyCodeBlock
                    code={issue.tailwindFix}
                    issueTitle={issue.title}
                  />
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
