"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileText,
  Info,
  Maximize2,
  RotateCcw,
  Terminal,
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
    dot: string;
    icon: typeof AlertOctagon;
    label: string;
  }
> = {
  Critical: {
    badge: "border-red-200 bg-red-50 text-red-700",
    dot: "bg-red-600",
    icon: AlertOctagon,
    label: "Critical",
  },
  Warning: {
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
    icon: AlertTriangle,
    label: "Warning",
  },
  Suggestion: {
    badge: "border-zinc-200 bg-zinc-100 text-zinc-700",
    dot: "bg-sky-600",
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
    <div className="mt-4 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between border-b border-zinc-800/90 bg-zinc-900/70 px-3 py-1.5">
        <span
          id={labelId}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-zinc-400"
        >
          <Terminal className="h-3 w-3" aria-hidden="true" />
          Tailwind fix
        </span>

        <div className="flex items-center gap-2">
          <span role="status" aria-live="polite" className="sr-only">
            {liveMessage}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy Tailwind fix for ${issueTitle}`}
            className={`inline-flex min-h-[26px] min-w-[26px] cursor-pointer items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              copyState === "copied"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : copyState === "failed"
                  ? "border-red-500/40 bg-red-500/15 text-red-300"
                  : "border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            }`}
          >
            {copyState === "copied" ? (
              <>
                <Check className="h-3 w-3" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : copyState === "failed" ? (
              <span>Failed</span>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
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
  const radius = 38;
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
      <div className="flex flex-col gap-3 border-b border-zinc-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span>Audit Report</span>
            <span aria-hidden="true">/</span>
            <span className="truncate font-mono text-zinc-700">{fileName}</span>
          </div>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-zinc-900">
            Accessibility &amp; UX Findings
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Export .md
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download .json
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            New Audit
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr] lg:items-start">
        <aside className="space-y-4 lg:sticky lg:top-20">
          <section
            aria-labelledby="scorecard-heading"
            className="rounded-xl border border-zinc-200 bg-white p-5"
          >
            <div className="flex items-center gap-4">
              <div
                role="img"
                aria-label={`Overall score: ${report.overallScore} out of 100 (${scoreTheme.label})`}
                className="relative flex h-24 w-24 shrink-0 items-center justify-center"
              >
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 92 92">
                  <circle
                    cx="46"
                    cy="46"
                    r={radius}
                    fill="none"
                    stroke="#e4e4e7"
                    strokeWidth="7"
                  />
                  <circle
                    cx="46"
                    cy="46"
                    r={radius}
                    fill="none"
                    stroke={scoreTheme.stroke}
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className={`text-2xl font-bold tracking-tight tabular-nums ${scoreTheme.text}`}
                  >
                    {report.overallScore}
                  </span>
                  <span className="font-mono text-[10px] text-zinc-400">
                    / 100
                  </span>
                </div>
              </div>

              <div className="min-w-0 space-y-1.5">
                <span
                  className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${scoreTheme.pill}`}
                >
                  {scoreTheme.label}
                </span>
                <h2
                  id="scorecard-heading"
                  className="text-sm font-semibold text-zinc-900"
                >
                  Audit Score
                </h2>
                <p className="text-xs tabular-nums text-zinc-500">
                  {report.issues.length} findings logged
                </p>
              </div>
            </div>

            <p className="mt-4 border-t border-zinc-100 pt-4 text-xs leading-relaxed text-zinc-700">
              {report.summary}
            </p>

            <div className="mt-4 space-y-1.5 border-t border-zinc-100 pt-3">
              {AUDIT_SEVERITIES.map((severity) => {
                const style = SEVERITY_STYLES[severity];
                return (
                  <div
                    key={severity}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="inline-flex items-center gap-2 text-zinc-700">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${style.dot}`}
                      />
                      {style.label}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-zinc-900">
                      {severityCounts[severity]}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {previewUrl && (
            <section
              aria-label="Audited screenshot"
              className="overflow-hidden rounded-xl border border-zinc-200 bg-white"
            >
              <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
                <span className="text-xs font-medium text-zinc-700">
                  Reference Screenshot
                </span>
                <button
                  type="button"
                  onClick={() => dialogRef.current?.showModal()}
                  className="inline-flex min-h-[26px] cursor-pointer items-center gap-1 rounded border border-zinc-300 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 transition hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                >
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  Inspect
                </button>
              </div>

              <button
                type="button"
                onClick={() => dialogRef.current?.showModal()}
                aria-label={`Open full preview of ${fileName}`}
                className="block w-full cursor-pointer bg-zinc-100 p-2.5 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-zinc-900"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt={`Screenshot thumbnail for ${fileName}`}
                  className="max-h-52 w-full rounded border border-zinc-200 bg-white object-cover object-top"
                />
              </button>

              <dialog
                ref={dialogRef}
                aria-labelledby={dialogTitleId}
                className="m-auto max-h-[90vh] max-w-5xl rounded-xl border border-zinc-200 bg-white p-0 shadow-2xl backdrop:bg-zinc-950/70"
              >
                <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
                  <h3
                    id={dialogTitleId}
                    className="truncate font-mono text-xs font-semibold text-zinc-900"
                  >
                    {fileName}
                  </h3>
                  <button
                    type="button"
                    onClick={() => dialogRef.current?.close()}
                    aria-label="Close preview"
                    className="inline-flex min-h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="bg-zinc-100 p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={`Full preview of ${fileName}`}
                    className="mx-auto max-h-[75vh] w-auto rounded border border-zinc-200 bg-white object-contain"
                  />
                </div>
              </dialog>
            </section>
          )}
        </aside>

        <section aria-labelledby="issues-heading" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2
              id="issues-heading"
              className="text-sm font-semibold text-zinc-900"
            >
              Issues ({filteredIssues.length})
            </h2>

            <div
              role="group"
              aria-label="Filter findings by severity"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-white p-1"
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
                    className={`inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 ${
                      isSelected
                        ? "bg-zinc-900 text-white"
                        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                    }`}
                  >
                    <span>{filter}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isSelected ? "text-zinc-300" : "text-zinc-400"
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
            <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center">
              <p className="text-sm font-medium text-zinc-900">
                No {activeFilter.toLowerCase()} issues found for this screen.
              </p>
              <button
                type="button"
                onClick={() => setActiveFilter("All")}
                className="mt-3 inline-flex min-h-[32px] cursor-pointer items-center rounded-md border border-zinc-300 bg-white px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Show all issues
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredIssues.map((issue, index) => {
                const style = SEVERITY_STYLES[issue.severity];
                const Icon = style.icon;

                return (
                  <article
                    key={`${issue.title}-${index}`}
                    className="rounded-xl border border-zinc-200 bg-white p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}
                      >
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {style.label}
                      </span>
                      <span className="inline-flex items-center rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                        {issue.category}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-sm font-semibold text-zinc-900 sm:text-base">
                      {issue.title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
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
    </div>
  );
}
