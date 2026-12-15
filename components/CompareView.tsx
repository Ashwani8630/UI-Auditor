"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Columns2,
  Eye,
  EyeOff,
  ExternalLink,
  FileImage,
  Lightbulb,
  Monitor,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { AuditIssue, AuditSeverity } from "@/lib/schema";

interface CompareViewProps {
  fileName: string;
  previewUrl: string | null;
  cleanHtml?: string;
  previewHtml?: string;
  issues: AuditIssue[];
  selectedIndices: Set<number>;
  onToggleIssue: (index: number) => void;
  onToggleGroup: (indices: number[]) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  renderCodeBlock: (code: string, title: string, label: string) => React.ReactNode;
}

type CompareMode = "side-by-side" | "slider";
type ViewportMode = "desktop" | "mobile";

const SIDE_BY_SIDE_HEIGHT = 480;
const SLIDER_HEIGHT = 500;
const DESKTOP_WIDTH = 1280;
const MOBILE_WIDTH = 390;

const SEVERITY_DOT: Record<AuditSeverity, string> = {
  Critical: "bg-red-600",
  Warning: "bg-amber-500",
  Suggestion: "bg-sky-600",
};

function stripScriptTags(html: string): string {
  return html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
}

function buildPreviewSrcDoc(html: string, showMarkers: boolean): string {
  const safeMarkup = stripScriptTags(html);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>UI Auditor — Fixed UI Preview</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
            serif: ['"Fraunces"', 'Georgia', 'serif'],
            mono: ['"JetBrains Mono"', 'monospace'],
          }
        }
      }
    };
  </script>
  <style>
    html, body {
      margin: 0;
      padding: 0;
      background: #fafafa;
      color: #18181b;
      font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .preview-root {
      min-height: 100vh;
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body.show-markers [data-fix-id]:not([class*="fixed"]):not([class*="absolute"]):not([class*="sticky"]),
    body.show-markers [data-fix-ids]:not([class*="fixed"]):not([class*="absolute"]):not([class*="sticky"]),
    body.show-markers [data-fix-added]:not([class*="fixed"]):not([class*="absolute"]):not([class*="sticky"]) {
      position: relative;
    }
    body.show-markers [data-fix-id],
    body.show-markers [data-fix-ids],
    body.show-markers [data-fix-added] {
      outline: 2px dashed #d97706;
      outline-offset: 3px;
    }
    body.show-markers [data-fix-kind="suggestion"] {
      outline-color: #0284c7;
    }
    body.show-markers [data-fix-label]::after {
      content: attr(data-fix-label);
      position: absolute;
      top: -10px;
      right: -2px;
      z-index: 40;
      padding: 1px 5px;
      border-radius: 4px;
      background: #d97706;
      color: #ffffff;
      font-family: "JetBrains Mono", monospace;
      font-size: 10px;
      font-weight: 600;
      line-height: 14px;
      pointer-events: none;
    }
    body.show-markers [data-fix-kind="suggestion"][data-fix-label]::after {
      background: #0284c7;
    }
    [data-ui-auditor-highlight="true"] {
      outline: 3px solid #9F1239 !important;
      outline-offset: 4px !important;
      box-shadow: 0 0 0 6px rgba(159, 18, 57, 0.18) !important;
      transition: outline-color 120ms ease, box-shadow 120ms ease;
    }
  </style>
</head>
<body class="${showMarkers ? "show-markers" : ""}">
  <div class="preview-root">${safeMarkup}</div>
  <script>
    window.addEventListener("message", function (event) {
      if (!event.data) return;
      if (event.data.type === "ui-auditor-markers") {
        document.body.classList.toggle("show-markers", Boolean(event.data.enabled));
        return;
      }
      if (event.data.type !== "ui-auditor-highlight") return;
      document.querySelectorAll("[data-ui-auditor-highlight]").forEach(function (el) {
        el.removeAttribute("data-ui-auditor-highlight");
      });
      var id = event.data.fixId;
      if (id === null || id === undefined) return;
      var target = String(id);
      document.querySelectorAll("[data-fix-id], [data-fix-ids], [data-fix-added]").forEach(function (el) {
        var single = el.getAttribute("data-fix-id");
        var added = el.getAttribute("data-fix-added");
        var multi = (el.getAttribute("data-fix-ids") || "").split(",").map(function (s) { return s.trim(); });
        if (single === target || added === target || multi.indexOf(target) !== -1) {
          el.setAttribute("data-ui-auditor-highlight", "true");
        }
      });
    });
  </script>
</body>
</html>`;
}

export function CompareView({
  fileName,
  previewUrl,
  cleanHtml,
  previewHtml,
  issues,
  selectedIndices,
  onToggleIssue,
  onToggleGroup,
  onSelectAll,
  onDeselectAll,
  renderCodeBlock,
}: CompareViewProps) {
  const [mode, setMode] = useState<CompareMode>("side-by-side");
  const [viewportMode, setViewportMode] = useState<ViewportMode>("desktop");
  const [showMarkers, setShowMarkers] = useState(true);
  const [originalZoomed, setOriginalZoomed] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const [containerWidth, setContainerWidth] = useState<number>(0);

  const previewWrapperRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const sliderId = useId();

  const srcDoc = useMemo(() => {
    const markup = previewHtml ?? cleanHtml;
    if (!markup) return null;
    return buildPreviewSrcDoc(markup, showMarkers);
  }, [previewHtml, cleanHtml, showMarkers]);

  const cleanSrcDoc = useMemo(() => {
    if (!cleanHtml) return null;
    return buildPreviewSrcDoc(cleanHtml, false);
  }, [cleanHtml]);

  const fixIndices = useMemo(
    () =>
      issues
        .map((issue, idx) => ({ issue, idx }))
        .filter(({ issue }) => issue.severity !== "Suggestion")
        .map(({ idx }) => idx),
    [issues],
  );

  const suggestionIndices = useMemo(
    () =>
      issues
        .map((issue, idx) => ({ issue, idx }))
        .filter(({ issue }) => issue.severity === "Suggestion")
        .map(({ idx }) => idx),
    [issues],
  );

  const selectedFixCount = fixIndices.filter((i) =>
    selectedIndices.has(i),
  ).length;
  const selectedSuggestionCount = suggestionIndices.filter((i) =>
    selectedIndices.has(i),
  ).length;

  useEffect(() => {
    const el = previewWrapperRef.current;
    if (!el) return;

    const updateWidth = () => {
      setContainerWidth(el.clientWidth);
    };
    updateWidth();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mode, cleanHtml]);

  function highlightFixInPreview(fixId: number | null) {
    iframeRef.current?.contentWindow?.postMessage(
      { type: "ui-auditor-highlight", fixId },
      "*",
    );
  }

  function handleToggleMarkers() {
    const next = !showMarkers;
    setShowMarkers(next);
    iframeRef.current?.contentWindow?.postMessage(
      { type: "ui-auditor-markers", enabled: next },
      "*",
    );
  }

  function handleOpenAfterInNewTab() {
    if (!cleanSrcDoc) return;
    const blob = new Blob([cleanSrcDoc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  function handleOpenOriginalInNewTab() {
    if (!previewUrl) return;
    window.open(previewUrl, "_blank", "noopener,noreferrer");
  }

  function handleScreenshotLoad(event: React.SyntheticEvent<HTMLImageElement>) {
    const img = event.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      setViewportMode(
        img.naturalHeight > img.naturalWidth * 1.1 ? "mobile" : "desktop",
      );
    }
  }

  if (!cleanHtml || !srcDoc) {
    return (
      <div className="rounded-xl border border-[#E4E4E7] bg-white p-8 text-center">
        <p className="text-sm font-semibold text-[#18181B]">
          After preview isn&apos;t available for this saved audit
        </p>
        <p className="mt-1 text-xs text-[#52525B]">
          This entry was saved before full-code previews were added. Run a fresh
          audit on this screenshot to compare Before vs After.
        </p>
      </div>
    );
  }

  const targetViewportWidth =
    viewportMode === "desktop" ? DESKTOP_WIDTH : MOBILE_WIDTH;
  const frameHeight = mode === "side-by-side" ? SIDE_BY_SIDE_HEIGHT : SLIDER_HEIGHT;
  const effectiveContainerWidth = containerWidth || 540;
  const scale = Math.min(1, effectiveContainerWidth / targetViewportWidth);
  const virtualDesktopHeight = Math.max(Math.round(frameHeight / scale), 1600);
  const scaledWrapperHeight = Math.round(virtualDesktopHeight * scale);

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#18181B]">
            Before vs After Comparison
          </h2>
          <p className="text-xs text-[#52525B]">
            Side-by-side comparison at{" "}
            <span className="font-mono text-[#18181B]">
              {targetViewportWidth}px
            </span>{" "}
            {viewportMode} width.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Preview viewport width"
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] bg-white p-1"
          >
            <button
              type="button"
              aria-pressed={viewportMode === "desktop"}
              onClick={() => setViewportMode("desktop")}
              className={`inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
                viewportMode === "desktop"
                  ? "bg-[#18181B] text-white"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              Desktop
            </button>
            <button
              type="button"
              aria-pressed={viewportMode === "mobile"}
              onClick={() => setViewportMode("mobile")}
              className={`inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
                viewportMode === "mobile"
                  ? "bg-[#18181B] text-white"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              Mobile
            </button>
          </div>

          <div
            role="group"
            aria-label="Comparison view mode"
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] bg-white p-1"
          >
            <button
              type="button"
              aria-pressed={mode === "side-by-side"}
              onClick={() => setMode("side-by-side")}
              className={`inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
                mode === "side-by-side"
                  ? "bg-[#18181B] text-white"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              Side-by-Side
            </button>
            <button
              type="button"
              aria-pressed={mode === "slider"}
              onClick={() => setMode("slider")}
              className={`inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
                mode === "slider"
                  ? "bg-[#18181B] text-white"
                  : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Split Slider
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenAfterInNewTab}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#9F1239] hover:bg-[#F4F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#9F1239]" aria-hidden="true" />
            <span>Open After in New Tab</span>
          </button>
        </div>
      </div>

      {/* Live Fixes & Suggestions Control Bar */}
      <section
        aria-label="Toggle fixes and suggestions live on After preview"
        className="rounded-xl border border-[#E4E4E7] bg-white p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#18181B]">
              Live Fixes &amp; Suggestions
            </span>
            <span className="rounded bg-[#CCFBF1] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#115E59]">
              {selectedIndices.size} / {issues.length} active
            </span>

            {fixIndices.length > 0 && (
              <button
                type="button"
                aria-pressed={selectedFixCount === fixIndices.length}
                onClick={() => onToggleGroup(fixIndices)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
                  selectedFixCount === fixIndices.length
                    ? "border-amber-300 bg-amber-50 text-amber-900"
                    : selectedFixCount > 0
                      ? "border-amber-200 bg-amber-50/50 text-amber-800"
                      : "border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B]"
                }`}
              >
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                <span>Fixes</span>
                <span className="font-mono tabular-nums">
                  {selectedFixCount}/{fixIndices.length}
                </span>
              </button>
            )}

            {suggestionIndices.length > 0 && (
              <button
                type="button"
                aria-pressed={
                  selectedSuggestionCount === suggestionIndices.length
                }
                onClick={() => onToggleGroup(suggestionIndices)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
                  selectedSuggestionCount === suggestionIndices.length
                    ? "border-sky-300 bg-sky-50 text-sky-900"
                    : selectedSuggestionCount > 0
                      ? "border-sky-200 bg-sky-50/50 text-sky-800"
                      : "border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B]"
                }`}
              >
                <Lightbulb className="h-3 w-3" aria-hidden="true" />
                <span>Suggestions</span>
                <span className="font-mono tabular-nums">
                  {selectedSuggestionCount}/{suggestionIndices.length}
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={showMarkers}
              onClick={handleToggleMarkers}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] ${
                showMarkers
                  ? "border-[#9F1239]/40 bg-[#FFE4E6]/50 text-[#881337]"
                  : "border-[#E4E4E7] bg-white text-[#52525B] hover:bg-[#F4F4F5]"
              }`}
            >
              {showMarkers ? (
                <Eye className="h-3 w-3" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3 w-3" aria-hidden="true" />
              )}
              <span>Outlines {showMarkers ? "On" : "Off"}</span>
            </button>

            <button
              type="button"
              onClick={onSelectAll}
              disabled={selectedIndices.size === issues.length}
              className="cursor-pointer rounded border border-[#E4E4E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18181B] hover:bg-[#F4F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={onDeselectAll}
              disabled={selectedIndices.size === 0}
              className="cursor-pointer rounded border border-[#E4E4E7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Skip All
            </button>
          </div>
        </div>

        <p className="mt-1.5 text-[11px] text-[#52525B]">
          Click any fix or suggestion to toggle it live. Dashed outlines show
          changed elements (<span className="font-medium text-amber-700">amber = fix</span>,{" "}
          <span className="font-medium text-sky-700">blue = suggestion</span>);
          hover a chip to spotlight its exact target.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {issues.map((issue, idx) => {
            const isChecked = selectedIndices.has(idx);
            const isSuggestion = issue.severity === "Suggestion";
            return (
              <label
                key={`${issue.title}-${idx}`}
                onMouseEnter={() => highlightFixInPreview(idx)}
                onMouseLeave={() => highlightFixInPreview(null)}
                title={`${issue.severity} (${issue.category}): ${issue.tailwindFix}`}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition select-none ${
                  isChecked
                    ? "border-[#9F1239]/35 bg-[#FFE4E6]/35 font-medium text-[#18181B]"
                    : "border-[#E4E4E7] bg-[#FAFAFA] text-[#71717A] line-through decoration-[#A1A1AA]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleIssue(idx)}
                  className="h-3.5 w-3.5 rounded border-[#D4D4D8] accent-[#9F1239]"
                />
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    isChecked ? SEVERITY_DOT[issue.severity] : "bg-[#D4D4D8]"
                  }`}
                />
                <span
                  className={`rounded px-1 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                    isSuggestion
                      ? "bg-sky-100 text-sky-800"
                      : "bg-amber-100 text-amber-900"
                  }`}
                >
                  #{idx + 1} {isSuggestion ? "Suggestion" : "Fix"}
                </span>
                <span className="max-w-[240px] truncate">{issue.title}</span>
              </label>
            );
          })}
        </div>
      </section>

      {mode === "side-by-side" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="min-w-0 overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-[#E4E4E7] bg-[#F4F4F5] px-4 py-2.5">
              <span className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-[#18181B]">
                <span className="rounded bg-[#FFDAD6] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#93000A]">
                  Before
                </span>
                Original Screenshot
              </span>

              <div className="flex items-center gap-2">
                {previewUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => setOriginalZoomed((z) => !z)}
                      aria-pressed={originalZoomed}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#E4E4E7] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#18181B] hover:bg-[#EFEFF1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
                    >
                      {originalZoomed ? (
                        <>
                          <ZoomOut className="h-3 w-3" aria-hidden="true" />
                          <span>Fit</span>
                        </>
                      ) : (
                        <>
                          <ZoomIn className="h-3 w-3" aria-hidden="true" />
                          <span>100%</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenOriginalInNewTab}
                      className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] font-medium text-[#52525B] hover:text-[#18181B] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
                    >
                      <span>New tab</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div
              className={`h-[480px] bg-white ${
                originalZoomed
                  ? "overflow-auto p-1"
                  : "flex items-center justify-center overflow-hidden p-1"
              }`}
            >
              {previewUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewUrl}
                  alt={`Original uploaded screenshot ${fileName}`}
                  onLoad={handleScreenshotLoad}
                  className={
                    originalZoomed
                      ? "max-w-none bg-white"
                      : "h-full w-full bg-white object-contain"
                  }
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-xs text-[#52525B]">
                  <FileImage className="h-6 w-6 text-[#71717A]" aria-hidden="true" />
                  <span>Original thumbnail unavailable</span>
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-[#E4E4E7] bg-[#F4F4F5] px-4 py-2.5">
              <span className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold text-[#18181B]">
                <span className="rounded bg-[#CCFBF1] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#115E59]">
                  After
                </span>
                <span>
                  {selectedIndices.size === 0
                    ? "Original State (0 Applied)"
                    : `${selectedIndices.size} ${selectedIndices.size === 1 ? "Change" : "Changes"} Applied`}
                </span>
              </span>
              <button
                type="button"
                onClick={handleOpenAfterInNewTab}
                className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] font-medium text-[#0F766E] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <span>New tab</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            <div
              ref={previewWrapperRef}
              className="relative flex h-[480px] w-full justify-center overflow-x-hidden overflow-y-auto bg-white"
            >
              <div
                style={{
                  width: `${Math.round(targetViewportWidth * scale)}px`,
                  height: `${scaledWrapperHeight}px`,
                }}
                className="relative shrink-0 overflow-hidden bg-white"
              >
                <iframe
                  ref={iframeRef}
                  title={`Fixed UI preview for ${fileName}`}
                  srcDoc={srcDoc}
                  sandbox="allow-scripts"
                  style={{
                    width: `${targetViewportWidth}px`,
                    height: `${virtualDesktopHeight}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                  }}
                  className="border-0 bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="min-w-0 overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] bg-[#F4F4F5] px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#18181B]">
              <span className="rounded bg-[#FFDAD6] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#93000A]">
                Before
              </span>
              <span className="text-[#52525B]">vs</span>
              <span className="rounded bg-[#CCFBF1] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#115E59]">
                After ({selectedIndices.size}/{issues.length})
              </span>
            </div>

            <div className="flex items-center gap-3">
              <label
                htmlFor={sliderId}
                className="font-mono text-[11px] text-[#52525B]"
              >
                Split: <span className="tabular-nums">{splitPercent}%</span>
              </label>
              <input
                id={sliderId}
                type="range"
                min={0}
                max={100}
                value={splitPercent}
                onChange={(e) => setSplitPercent(Number(e.target.value))}
                className="w-32 accent-[#9F1239] sm:w-44"
              />
            </div>
          </div>

          <div
            ref={previewWrapperRef}
            className="relative h-[500px] w-full overflow-hidden bg-white"
          >
            <div className="absolute inset-0 flex justify-center overflow-hidden bg-white">
              <div
                style={{
                  width: `${Math.round(targetViewportWidth * scale)}px`,
                  height: `${SLIDER_HEIGHT}px`,
                }}
                className="relative overflow-hidden bg-white"
              >
                <iframe
                  ref={iframeRef}
                  title={`Fixed UI preview for ${fileName}`}
                  srcDoc={srcDoc}
                  sandbox="allow-scripts"
                  style={{
                    width: `${targetViewportWidth}px`,
                    height: `${virtualDesktopHeight}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                  }}
                  className="border-0 bg-white"
                />
              </div>
            </div>

            <div
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              className="absolute inset-0 flex items-center justify-center bg-white p-1"
            >
              {previewUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewUrl}
                  alt={`Original uploaded screenshot ${fileName}`}
                  onLoad={handleScreenshotLoad}
                  className="h-full w-full bg-white object-contain"
                />
              ) : (
                <span className="text-xs text-[#52525B]">
                  Original thumbnail unavailable
                </span>
              )}
            </div>

            <div
              aria-hidden="true"
              style={{ left: `${splitPercent}%` }}
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 -translate-x-1/2 bg-[#9F1239] shadow"
            />
          </div>
        </div>
      )}

      <div className="min-w-0">
        {renderCodeBlock(
          cleanHtml,
          `Full improved HTML + Tailwind code for ${fileName}`,
          `Main HTML + Tailwind Code (${selectedIndices.size}/${issues.length} applied)`,
        )}
      </div>
    </div>
  );
}
