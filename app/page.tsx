"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AlertCircle, ArrowRight, Clock, FileImage, Scan, X } from "lucide-react";
import { AuditDashboard } from "@/components/AuditDashboard";
import { HistoryDialog } from "@/components/HistoryDialog";
import { LoadingState } from "@/components/LoadingState";
import { UploadZone } from "@/components/UploadZone";
import {
  type AuditHistoryItem,
  addAuditHistoryItem,
  clearAllAuditHistory,
  createThumbnailDataUrl,
  formatHistoryDate,
  getAuditHistoryServerSnapshot,
  getAuditHistorySnapshot,
  removeAuditHistoryItem,
  subscribeAuditHistory,
} from "@/lib/history";
import type { AuditReport } from "@/lib/schema";

type ViewState = "idle" | "loading" | "results";

interface ApiErrorPayload {
  error?: string;
}

function revokeIfBlobUrl(url: string | null) {
  if (url && url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

/**
 * Downscales large Retina screenshots (e.g. 2948px) to max 1440px before
 * uploading to the AI API so vision tokenization stays fast while keeping the
 * full-resolution blob preview intact for the user.
 */
async function prepareImageForAudit(file: File): Promise<File> {
  const maxWidth = 1440;
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Image decode failed"));
      img.src = objectUrl;
    });

    if (img.naturalWidth <= maxWidth && file.size <= 1_000_000) {
      return file;
    }

    const scale =
      img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.88),
    );
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "screenshot";
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function HomePage() {
  const [viewState, setViewState] = useState<ViewState>("idle");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [activeFileName, setActiveFileName] = useState<string>("screenshot.png");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const history = useSyncExternalStore(
    subscribeAuditHistory,
    getAuditHistorySnapshot,
    getAuditHistoryServerSnapshot,
  );
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  useEffect(() => {
    return () => {
      revokeIfBlobUrl(previewUrl);
    };
  }, [previewUrl]);

  function handleFileSelect(file: File) {
    revokeIfBlobUrl(previewUrl);
    setSelectedFile(file);
    setActiveFileName(file.name);
    setPreviewUrl(URL.createObjectURL(file));
    setApiError(null);
  }

  function handleClearFile() {
    revokeIfBlobUrl(previewUrl);
    setSelectedFile(null);
    setActiveFileName("screenshot.png");
    setPreviewUrl(null);
    setApiError(null);
  }

  function handleReset() {
    handleClearFile();
    setReport(null);
    setViewState("idle");
  }

  function handleOpenHistoryItem(item: AuditHistoryItem) {
    revokeIfBlobUrl(previewUrl);
    setSelectedFile(null);
    setActiveFileName(item.fileName);
    setPreviewUrl(item.thumbnailDataUrl);
    setReport(item.report);
    setApiError(null);
    setViewState("results");
    setIsHistoryOpen(false);
  }

  function handleDeleteHistoryItem(id: string) {
    removeAuditHistoryItem(id);
  }

  function handleClearHistory() {
    clearAllAuditHistory();
  }

  async function handleRunAudit(fileOverride?: File) {
    const fileToSend = fileOverride ?? selectedFile;
    if (!fileToSend) return;

    setActiveFileName(fileToSend.name);
    setApiError(null);
    setViewState("loading");

    try {
      const optimizedFile = await prepareImageForAudit(fileToSend);
      const formData = new FormData();
      formData.append("image", optimizedFile);

      const res = await fetch("/api/audit", {
        method: "POST",
        body: formData,
      });

      const payload: unknown = await res.json().catch(() => null);

      if (!res.ok) {
        const errorMsg =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof (payload as ApiErrorPayload).error === "string"
            ? (payload as ApiErrorPayload).error
            : `Audit request failed (HTTP ${res.status}).`;
        throw new Error(errorMsg);
      }

      const validatedReport = payload as AuditReport;
      setReport(validatedReport);
      setViewState("results");

      // Persist report + lightweight thumbnail to localStorage without blocking UI
      const thumbnailDataUrl = await createThumbnailDataUrl(fileToSend);
      addAuditHistoryItem({
        fileName: fileToSend.name,
        thumbnailDataUrl,
        report: validatedReport,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while running the audit.";
      setApiError(message);
      setViewState("idle");
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#18181B]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-[#9F1239] focus:px-3.5 focus:py-2 focus:text-xs font-medium text-white"
      >
        Skip to main content
      </a>

      <header className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#9F1239] text-white"
            >
              <Scan className="h-[18px] w-[18px]" />
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[15px] font-semibold leading-[22px] tracking-[-0.005em] text-[#18181B]">
                UI Auditor
              </span>
              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-[#E4E4E7] sm:inline-block"
              />
              <span className="hidden text-[13px] leading-[19px] text-[#52525B] sm:inline">
                WCAG 2.1 AA &amp; UX Review
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="inline-flex min-h-[30px] cursor-pointer items-center gap-2 rounded-[6px] border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-[#18181B] transition-colors hover:border-[#9F1239] hover:bg-[#F4F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
            >
              <Clock className="h-3.5 w-3.5 text-[#9F1239]" aria-hidden="true" />
              <span>History</span>
              <span className="rounded bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[#52525B]">
                {history.length}
              </span>
            </button>

            <div className="hidden items-center gap-2 rounded-full border border-[#E4E4E7] bg-[#F4F4F5] px-3 py-1 md:inline-flex">
              <span
                role="status"
                aria-label="Gemini 3.6 Flash ready"
                className="inline-block h-2 w-2 rounded-full bg-[#0F766E]"
              />
              <span className="font-mono text-xs font-medium text-[#52525B]">
                Gemini 3.6 Flash
              </span>
            </div>

            <span className="hidden items-center justify-center rounded-[6px] border border-[#E4E4E7] bg-[#EEF2FF] px-2 py-1 font-mono text-xs font-medium tabular-nums text-[#312E81] sm:inline-flex">
              WCAG 2.1 AA
            </span>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-6 py-12 focus:outline-none"
      >
        {apiError && (
          <div
            role="alert"
            className="mx-auto flex w-full max-w-4xl items-start justify-between gap-3 rounded-lg border border-[#BA1A1A]/30 bg-[#FFDAD6]/60 px-4 py-3 text-sm text-[#93000A]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#BA1A1A]"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Audit failed</p>
                <p className="mt-0.5 text-xs sm:text-sm">{apiError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setApiError(null)}
              aria-label="Dismiss error message"
              className="inline-flex min-h-[28px] min-w-[28px] shrink-0 cursor-pointer items-center justify-center rounded text-[#93000A] hover:bg-[#FFDAD6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BA1A1A]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {viewState === "idle" && (
          <>
            <UploadZone
              selectedFile={selectedFile}
              previewUrl={previewUrl}
              onFileSelect={handleFileSelect}
              onClearFile={handleClearFile}
              onRunAudit={handleRunAudit}
            />

            {history.length > 0 && (
              <section
                aria-label="Recent audit history"
                className="flex flex-col gap-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B]">
                    Recent Audits
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsHistoryOpen(true)}
                    className="cursor-pointer font-mono text-xs font-medium text-[#9F1239] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
                  >
                    View all ({history.length})
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {history.slice(0, 3).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpenHistoryItem(item)}
                      className="group flex cursor-pointer items-center gap-3 rounded-[12px] border border-[#E4E4E7] bg-white p-3.5 text-left transition-colors duration-150 hover:border-[#9F1239] hover:bg-[#F4F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
                    >
                      <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-[#E4E4E7] bg-[#F4F4F5]">
                        {item.thumbnailDataUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.thumbnailDataUrl}
                            alt={`Preview of ${item.fileName}`}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <FileImage
                            className="h-4 w-4 text-[#71717A]"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-xs font-semibold text-[#18181B]">
                          {item.fileName}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#52525B]">
                          Score {item.report.overallScore}/100 ·{" "}
                          {formatHistoryDate(item.createdAt)}
                        </p>
                      </div>

                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#71717A] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#9F1239]"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {viewState === "loading" && (
          <LoadingState
            fileName={selectedFile?.name ?? activeFileName}
            previewUrl={previewUrl}
          />
        )}

        {viewState === "results" && report && (
          <AuditDashboard
            key={`${activeFileName}-${report.overallScore}-${report.summary}`}
            report={report}
            fileName={selectedFile?.name ?? activeFileName}
            previewUrl={previewUrl}
            onReset={handleReset}
          />
        )}
      </main>

      <footer className="border-t border-[#E4E4E7] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-4 text-[13px] leading-[19px] text-[#52525B]">
          <span>UI Auditor · Next.js, TypeScript &amp; Tailwind CSS</span>
          <span>Processed in-memory; screenshots are never stored on server.</span>
        </div>
      </footer>

      <HistoryDialog
        open={isHistoryOpen}
        items={history}
        onClose={() => setIsHistoryOpen(false)}
        onSelect={handleOpenHistoryItem}
        onDelete={handleDeleteHistoryItem}
        onClearAll={handleClearHistory}
      />
    </div>
  );
}
