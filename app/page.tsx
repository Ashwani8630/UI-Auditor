"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ScanEye, ShieldCheck, X } from "lucide-react";
import { AuditDashboard } from "@/components/AuditDashboard";
import { LoadingState } from "@/components/LoadingState";
import { UploadZone } from "@/components/UploadZone";
import type { AuditReport } from "@/lib/schema";

type ViewState = "idle" | "loading" | "results";

interface ApiErrorPayload {
  error?: string;
}

export default function HomePage() {
  const [viewState, setViewState] = useState<ViewState>("idle");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // Clean up object URLs when the preview changes or component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileSelect(file: File) {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setApiError(null);
  }

  function handleClearFile() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setApiError(null);
  }

  function handleReset() {
    handleClearFile();
    setReport(null);
    setViewState("idle");
  }

  async function handleRunAudit(fileOverride?: File) {
    const fileToSend = fileOverride ?? selectedFile;
    if (!fileToSend) return;

    setApiError(null);
    setViewState("loading");

    try {
      const formData = new FormData();
      formData.append("image", fileToSend);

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

      setReport(payload as AuditReport);
      setViewState("results");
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
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-zinc-900 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-xs"
            >
              <ScanEye className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-zinc-900">
                UI Auditor
              </span>
              <span className="block text-xs text-zinc-600">
                WCAG 2.1 AA &amp; UX Review Tool
              </span>
            </div>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 sm:inline-flex">
            <ShieldCheck
              className="h-3.5 w-3.5 text-emerald-600"
              aria-hidden="true"
            />
            Gemini 3.5 Flash Lite
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10 focus:outline-none"
      >
        <div className="mb-8 space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
            Visual UI Accessibility &amp; UX Auditor
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base">
            Drop in a screenshot of any web or mobile screen to spot WCAG 2.1 AA
            contrast, layout, typography, and usability issues, along with
            Tailwind CSS fixes you can copy right into your code.
          </p>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Couldn&apos;t run the audit</p>
                <p className="mt-0.5 text-red-800">{apiError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setApiError(null)}
              aria-label="Dismiss error message"
              className="inline-flex min-h-[28px] min-w-[28px] shrink-0 items-center justify-center rounded-md text-red-700 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {viewState === "idle" && (
          <UploadZone
            selectedFile={selectedFile}
            previewUrl={previewUrl}
            onFileSelect={handleFileSelect}
            onClearFile={handleClearFile}
            onRunAudit={handleRunAudit}
          />
        )}

        {viewState === "loading" && (
          <LoadingState
            fileName={selectedFile?.name ?? "UI screenshot"}
            previewUrl={previewUrl}
          />
        )}

        {viewState === "results" && report && (
          <AuditDashboard
            report={report}
            fileName={selectedFile?.name ?? "screenshot.png"}
            previewUrl={previewUrl}
            onReset={handleReset}
          />
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white py-5">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6">
          <p>UI Auditor · Built with Next.js, Zod &amp; Tailwind CSS</p>
          <p>Screenshots are checked in memory and never saved to disk.</p>
        </div>
      </footer>
    </div>
  );
}
