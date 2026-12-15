"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  Columns2,
  Component,
  Copy,
  Download,
  FileText,
  Info,
  ListChecks,
  Maximize2,
  RotateCcw,
  Terminal,
  X,
} from "lucide-react";
import { CompareView } from "@/components/CompareView";
import { buildSelectiveHtmlResult, formatHtmlLines } from "@/lib/apply-fixes";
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
type DashboardTab = "issues" | "compare";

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

async function copyTextWithFallback(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return legacyCopyToClipboard(text);
  }
}

function buildCombinedFixesCode(issues: AuditIssue[]): string {
  return issues
    .map(
      (issue, idx) =>
        `/* ${idx + 1}. [${issue.severity} · ${issue.category}] ${issue.targetComponent ? `${issue.targetComponent}: ` : ""}${issue.title} */\n${issue.tailwindFix}`,
    )
    .join("\n\n");
}

function buildMarkdownReport(
  report: AuditReport,
  fileName: string,
  selectedIndices: Set<number>,
  liveHtml?: string,
): string {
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
    `## Component Changes (${report.issues.length})`,
    "",
  ];

  report.issues.forEach((issue, index) => {
    const statusLabel = selectedIndices.has(index) ? "Kept" : "Skipped";
    const component = issue.targetComponent
      ? ` · ${issue.targetComponent}`
      : "";
    lines.push(
      `### ${index + 1}. [${issue.severity}${component}] ${issue.title} (${statusLabel})`,
      `**Category:** ${issue.category}`,
      "",
      issue.description,
      "",
    );
    if (issue.beforeCode) {
      lines.push("**Before:**", "```html", issue.beforeCode, "```", "");
    }
    lines.push("**After (Fix):**", "```html", issue.tailwindFix, "```", "");
  });

  if (liveHtml) {
    lines.push(
      `## Main HTML + Tailwind Code (${selectedIndices.size}/${report.issues.length} changes kept)`,
      "```html",
      formatHtmlLines(liveHtml),
      "```",
      "",
    );
  }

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
  headerLabel?: string;
}

function CopyCodeBlock({
  code,
  issueTitle,
  headerLabel = "Tailwind fix",
}: CopyCodeBlockProps) {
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

    const ok = await copyTextWithFallback(code);
    setCopyState(ok ? "copied" : "failed");

    let announcement = ok ? "Copied code" : "Copy failed";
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
    <div className="mt-4 min-w-0 max-w-full overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between border-b border-zinc-800/90 bg-zinc-900/70 px-3 py-1.5">
        <span
          id={labelId}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-zinc-400"
        >
          <Terminal className="h-3 w-3" aria-hidden="true" />
          {headerLabel}
        </span>

        <div className="flex items-center gap-2">
          <span role="status" aria-live="polite" className="sr-only">
            {liveMessage}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy ${headerLabel} for ${issueTitle}`}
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
        className="max-h-96 w-full overflow-auto p-3.5 font-mono text-xs leading-relaxed text-zinc-100 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-zinc-400"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

interface DiffCodeBlockProps {
  beforeCode: string;
  afterCode: string;
  issueTitle: string;
  componentLabel: string;
  isIncluded: boolean;
}

function DiffCodeBlock({
  beforeCode,
  afterCode,
  issueTitle,
  componentLabel,
  isIncluded,
}: DiffCodeBlockProps) {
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

  const activeSnippet = isIncluded ? afterCode : beforeCode;

  async function handleCopy() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    const ok = await copyTextWithFallback(activeSnippet);
    setCopyState(ok ? "copied" : "failed");

    let announcement = ok ? "Copied snippet" : "Copy failed";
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

  const beforeLines = beforeCode.split("\n");
  const afterLines = afterCode.split("\n");

  return (
    <div className="mt-4 min-w-0 max-w-full overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/90 bg-zinc-900/70 px-3 py-1.5">
        <span
          id={labelId}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-zinc-300"
        >
          <Terminal className="h-3 w-3 text-zinc-400" aria-hidden="true" />
          <span>Line-by-line diff · {componentLabel}</span>
        </span>

        <div className="flex items-center gap-2">
          <span
            className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
              isIncluded
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            {isIncluded ? "Active: After" : "Active: Before (Original)"}
          </span>

          <span role="status" aria-live="polite" className="sr-only">
            {liveMessage}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy active code for ${issueTitle}`}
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
                <span>{isIncluded ? "Copy Fix" : "Copy Original"}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div
        role="region"
        aria-labelledby={labelId}
        tabIndex={0}
        className="max-h-72 w-full overflow-auto font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-zinc-400"
      >
        <div className="divide-y divide-zinc-900/80">
          <div
            className={`border-l-2 border-red-500/80 px-3 py-2 ${
              isIncluded ? "bg-red-950/35 text-red-200/90" : "bg-red-950/55 text-red-100"
            }`}
          >
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-red-400">
              Before (Original)
            </span>
            {beforeLines.map((line, i) => (
              <div key={`b-${i}`} className="whitespace-pre">
                <span className="mr-2 select-none text-red-400">-</span>
                {line}
              </div>
            ))}
          </div>

          <div
            className={`border-l-2 border-emerald-500/80 px-3 py-2 ${
              isIncluded
                ? "bg-emerald-950/40 text-emerald-100"
                : "bg-zinc-900/40 text-zinc-500 line-through"
            }`}
          >
            <span
              className={`mb-1 block text-[10px] font-semibold uppercase tracking-wider ${
                isIncluded ? "text-emerald-400" : "text-zinc-500"
              }`}
            >
              After (Fixed){!isIncluded ? " — Skipped" : ""}
            </span>
            {afterLines.map((line, i) => (
              <div key={`a-${i}`} className="whitespace-pre">
                <span
                  className={`mr-2 select-none ${
                    isIncluded ? "text-emerald-400" : "text-zinc-600"
                  }`}
                >
                  +
                </span>
                {line}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuditDashboard({
  report,
  fileName,
  previewUrl,
  onReset,
}: AuditDashboardProps) {
  const allIndices = useMemo(
    () => new Set(report.issues.map((_, index) => index)),
    [report.issues],
  );

  const [activeTab, setActiveTab] = useState<DashboardTab>("issues");
  const [activeFilter, setActiveFilter] = useState<SeverityFilter>("All");
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(
    () => new Set(allIndices),
  );

  const [copyAllState, setCopyAllState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const copyAllTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();

  useEffect(() => {
    return () => {
      if (copyAllTimerRef.current !== null) {
        window.clearTimeout(copyAllTimerRef.current);
      }
    };
  }, []);

  const selectiveResult = useMemo(() => {
    if (!report.improvedHtml) return undefined;
    return buildSelectiveHtmlResult(
      report.improvedHtml,
      report.issues,
      selectedIndices,
    );
  }, [report.improvedHtml, report.issues, selectedIndices]);
  const liveImprovedHtml = selectiveResult?.cleanHtml;
  const livePreviewHtml = selectiveResult?.previewHtml;
  const elementDiffs = selectiveResult?.elementDiffs ?? {};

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

  const indexedIssues = useMemo(
    () => report.issues.map((issue, index) => ({ issue, index })),
    [report.issues],
  );

  const filteredIssues = useMemo(() => {
    if (activeFilter === "All") return indexedIssues;
    return indexedIssues.filter(
      ({ issue }) => issue.severity === activeFilter,
    );
  }, [activeFilter, indexedIssues]);

  const selectedIssuesList = useMemo(
    () => report.issues.filter((_, index) => selectedIndices.has(index)),
    [report.issues, selectedIndices],
  );

  const baseName = fileName.replace(/\.[^.]+$/, "") || "ui-audit";

  function handleToggleIssue(index: number) {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  function handleToggleGroup(groupIndices: number[]) {
    if (groupIndices.length === 0) return;
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      const allGroupSelected = groupIndices.every((i) => prev.has(i));
      for (const i of groupIndices) {
        if (allGroupSelected) {
          next.delete(i);
        } else {
          next.add(i);
        }
      }
      return next;
    });
  }

  function handleSelectAll() {
    setSelectedIndices(new Set(allIndices));
  }

  function handleDeselectAll() {
    setSelectedIndices(new Set());
  }

  async function handleCopyAllCode() {
    if (selectedIndices.size === 0 && !liveImprovedHtml) return;

    if (copyAllTimerRef.current !== null) {
      window.clearTimeout(copyAllTimerRef.current);
    }

    const payload =
      liveImprovedHtml ?? buildCombinedFixesCode(selectedIssuesList);

    const ok = await copyTextWithFallback(payload);
    setCopyAllState(ok ? "copied" : "failed");

    copyAllTimerRef.current = window.setTimeout(() => {
      setCopyAllState("idle");
    }, 2000);
  }

  function handleExportMarkdown() {
    const md = buildMarkdownReport(
      report,
      fileName,
      selectedIndices,
      liveImprovedHtml,
    );
    triggerDownload(md, `${baseName}-audit.md`, "text/markdown;charset=utf-8");
  }

  function handleExportJson() {
    const exportPayload = {
      ...report,
      selectedIssueIndices: [...selectedIndices].sort((a, b) => a - b),
      improvedHtml: liveImprovedHtml ?? report.improvedHtml,
    };
    const json = JSON.stringify(exportPayload, null, 2);
    triggerDownload(
      json,
      `${baseName}-audit.json`,
      "application/json;charset=utf-8",
    );
  }

  const copyAllLabel =
    selectedIndices.size === report.issues.length
      ? "Copy All Code"
      : `Copy Main Code (${selectedIndices.size}/${report.issues.length})`;

  return (
    <div className="min-w-0 space-y-6">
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
            onClick={handleCopyAllCode}
            disabled={selectedIndices.size === 0 && !liveImprovedHtml}
            className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] disabled:cursor-not-allowed disabled:opacity-50 ${
              copyAllState === "copied"
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : copyAllState === "failed"
                  ? "border-red-300 bg-red-50 text-red-700"
                  : "border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50"
            }`}
          >
            {copyAllState === "copied" ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copyAllLabel}</span>
              </>
            )}
          </button>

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
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#9F1239] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#881337] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            New Audit
          </button>
        </div>
      </div>

      {/* Primary Workspace Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Audit workspace view"
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "issues"}
            onClick={() => setActiveTab("issues")}
            className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
              activeTab === "issues"
                ? "bg-[#9F1239] text-white"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Line-by-Line Fixes</span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                activeTab === "issues" ? "text-rose-100" : "text-zinc-400"
              }`}
            >
              {selectedIndices.size}/{report.issues.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "compare"}
            onClick={() => setActiveTab("compare")}
            className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
              activeTab === "compare"
                ? "bg-[#9F1239] text-white"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Before vs After</span>
          </button>
        </div>

        {activeTab === "issues" ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs">
              <span className="font-mono tabular-nums text-zinc-600">
                {selectedIndices.size}/{report.issues.length} kept
              </span>
              <span aria-hidden="true" className="text-zinc-300">
                ·
              </span>
              <button
                type="button"
                onClick={handleSelectAll}
                disabled={selectedIndices.size === report.issues.length}
                className="cursor-pointer font-medium text-zinc-800 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
              >
                Keep all
              </button>
              <button
                type="button"
                onClick={handleDeselectAll}
                disabled={selectedIndices.size === 0}
                className="cursor-pointer font-medium text-zinc-500 hover:text-zinc-800 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
              >
                Revert all
              </button>
            </div>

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
        ) : (
          <div className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs">
            <span className="text-zinc-500">Audit Score</span>
            <span
              className={`font-mono font-bold tabular-nums ${scoreTheme.text}`}
            >
              {report.overallScore}/100
            </span>
          </div>
        )}
      </div>

      {activeTab === "compare" ? (
        <CompareView
          fileName={fileName}
          previewUrl={previewUrl}
          cleanHtml={liveImprovedHtml}
          previewHtml={livePreviewHtml}
          issues={report.issues}
          selectedIndices={selectedIndices}
          onToggleIssue={handleToggleIssue}
          onToggleGroup={handleToggleGroup}
          onSelectAll={handleSelectAll}
          onDeselectAll={handleDeselectAll}
          renderCodeBlock={(code, title, label) => (
            <CopyCodeBlock
              code={code}
              issueTitle={title}
              headerLabel={label}
            />
          )}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
          <aside className="space-y-4 lg:sticky lg:top-6">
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
                    {report.issues.length} component changes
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
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab("compare")}
                      className="inline-flex min-h-[26px] cursor-pointer items-center gap-1 rounded border border-[#E4E4E7] bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-medium text-[#312E81] transition hover:bg-[#E0E7FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4338CA]"
                    >
                      <Columns2 className="h-3 w-3" aria-hidden="true" />
                      Compare
                    </button>
                    <button
                      type="button"
                      onClick={() => dialogRef.current?.showModal()}
                      className="inline-flex min-h-[26px] cursor-pointer items-center gap-1 rounded border border-zinc-300 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 transition hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                    >
                      <Maximize2 className="h-3 w-3" aria-hidden="true" />
                      Inspect
                    </button>
                  </div>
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

          <section
            aria-label="Line-by-line component fixes"
            className="min-w-0 space-y-4"
          >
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
                {filteredIssues.map(({ issue, index }) => {
                  const style = SEVERITY_STYLES[issue.severity];
                  const Icon = style.icon;
                  const isIncluded = selectedIndices.has(index);
                  const domDiff = elementDiffs[index];
                  const hasRealDomDiff =
                    domDiff !== undefined &&
                    domDiff.beforeSnippet.trim() !== domDiff.afterSnippet.trim();
                  const beforeSnippet = hasRealDomDiff
                    ? domDiff.beforeSnippet
                    : issue.beforeCode;
                  const afterSnippet = hasRealDomDiff
                    ? domDiff.afterSnippet
                    : issue.tailwindFix;
                  const componentName =
                    issue.targetComponent ?? `${issue.category} Element`;

                  return (
                    <article
                      key={`${issue.title}-${index}`}
                      className={`min-w-0 rounded-xl border p-5 transition ${
                        isIncluded
                          ? "border-zinc-200 bg-white"
                          : "border-dashed border-zinc-300 bg-zinc-50/70 opacity-85"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-700">
                            #{index + 1}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}
                          >
                            <Icon className="h-3 w-3" aria-hidden="true" />
                            {style.label}
                          </span>
                          <span className="inline-flex items-center rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                            {issue.category}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded border border-[#E4E4E7] bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-medium text-[#312E81]">
                            <Component className="h-3 w-3" aria-hidden="true" />
                            {componentName}
                          </span>
                        </div>

                        <div
                          role="group"
                          aria-label={`Decision for ${issue.title}`}
                          className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 p-0.5"
                        >
                          <button
                            type="button"
                            aria-pressed={isIncluded}
                            onClick={() => {
                              if (!isIncluded) handleToggleIssue(index);
                            }}
                            className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition ${
                              isIncluded
                                ? "bg-[#9F1239] text-white"
                                : "text-zinc-600 hover:text-zinc-900"
                            }`}
                          >
                            Keep fix
                          </button>
                          <button
                            type="button"
                            aria-pressed={!isIncluded}
                            onClick={() => {
                              if (isIncluded) handleToggleIssue(index);
                            }}
                            className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition ${
                              !isIncluded
                                ? "bg-zinc-900 text-white"
                                : "text-zinc-600 hover:text-zinc-900"
                            }`}
                          >
                            Let go
                          </button>
                        </div>
                      </div>

                      <h3 className="mt-2.5 text-sm font-semibold text-zinc-900 sm:text-base">
                        {issue.title}
                      </h3>

                      <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                        {issue.description}
                      </p>

                      {beforeSnippet ? (
                        <DiffCodeBlock
                          beforeCode={beforeSnippet}
                          afterCode={afterSnippet}
                          issueTitle={issue.title}
                          componentLabel={componentName}
                          isIncluded={isIncluded}
                        />
                      ) : (
                        <CopyCodeBlock
                          code={issue.tailwindFix}
                          issueTitle={issue.title}
                          headerLabel={`Tailwind fix · ${componentName}`}
                        />
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {liveImprovedHtml && (
              <div className="rounded-xl border border-zinc-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900">
                      Live Main Output Code
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Updates automatically line-by-line as you Keep or Let go
                      any component fix above.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("compare")}
                    className="inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#EEF2FF] px-2.5 py-1 text-xs font-medium text-[#312E81] transition hover:bg-[#E0E7FF]"
                  >
                    <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview Before vs After
                  </button>
                </div>

                <CopyCodeBlock
                  code={liveImprovedHtml}
                  issueTitle={fileName}
                  headerLabel={`Main HTML + Tailwind Code (${selectedIndices.size}/${report.issues.length} fixes kept)`}
                />
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
