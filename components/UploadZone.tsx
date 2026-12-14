"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileUp,
  ImagePlus,
  Loader2,
  Monitor,
  Play,
} from "lucide-react";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  isAllowedMimeType,
} from "@/lib/schema";
import {
  SAMPLE_UI_PRESETS,
  type SampleUiPreset,
  renderSampleToPngFile,
} from "@/lib/samples";

interface UploadZoneProps {
  selectedFile: File | null;
  previewUrl: string | null;
  onFileSelect: (file: File) => void;
  onClearFile: () => void;
  onRunAudit: (fileOverride?: File) => void;
}

const CHECKLIST_ITEMS = [
  {
    label: "WCAG 2.1 AA contrast",
    detail: "4.5:1 text · 3:1 UI controls",
    tabular: true,
  },
  {
    label: "Labels & error cues",
    detail: "Visible labels, non-color states",
    tabular: false,
  },
  {
    label: "Layout & spacing",
    detail: "Hierarchy, density, clipping",
    tabular: false,
  },
  {
    label: "Type & hit targets",
    detail: "Readable sizes, ≥24px targets",
    tabular: true,
  },
] as const;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function SampleWireframe({ presetId }: { presetId: string }) {
  if (presetId === "saas-pricing") {
    return (
      <div
        className="grid h-28 w-full grid-cols-3 gap-2 rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] p-3"
        aria-hidden="true"
      >
        <div className="flex flex-col justify-between rounded-[6px] border border-[#E4E4E7] bg-white p-1.5">
          <div className="h-1.5 w-2/3 rounded-[4px] bg-[#D4D4D8]" />
          <div className="h-2 w-full rounded-[4px] bg-[#E4E4E7]" />
        </div>
        <div className="flex flex-col justify-between rounded-[6px] bg-[#18181B] p-1.5">
          <div className="h-1.5 w-2/3 rounded-[4px] bg-[#71717A]" />
          <div className="h-2 w-full rounded-[4px] bg-[#9F1239]" />
        </div>
        <div className="flex flex-col justify-between rounded-[6px] border border-[#E4E4E7] bg-white p-1.5">
          <div className="h-1.5 w-2/3 rounded-[4px] bg-[#D4D4D8]" />
          <div className="h-2 w-full rounded-[4px] bg-[#E4E4E7]" />
        </div>
      </div>
    );
  }

  if (presetId === "checkout-form") {
    return (
      <div
        className="flex h-28 w-full flex-col justify-between gap-2 rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] p-3"
        aria-hidden="true"
      >
        <div className="h-2 w-1/2 rounded-[4px] bg-[#D4D4D8]" />
        <div className="h-5 w-full rounded-[6px] border border-[#BA1A1A] bg-white" />
        <div className="grid grid-cols-2 gap-2">
          <div className="h-5 rounded-[6px] border border-[#E4E4E7] bg-white" />
          <div className="h-5 rounded-[6px] bg-[#4338CA]" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-28 w-full flex-col gap-2 rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] p-3"
      aria-hidden="true"
    >
      <div className="grid grid-cols-3 gap-2">
        <div className="h-5 rounded-[6px] border border-[#E4E4E7] bg-white" />
        <div className="h-5 rounded-[6px] border border-[#E4E4E7] bg-white" />
        <div className="h-5 rounded-[6px] border border-[#E4E4E7] bg-white" />
      </div>
      <div className="flex flex-1 items-end gap-1.5 rounded-[6px] border border-[#E4E4E7] bg-white p-1.5">
        <div className="h-2/3 w-1/4 rounded-[4px] bg-[#E4E4E7]" />
        <div className="h-full w-1/4 rounded-[4px] bg-[#EEF2FF]" />
        <div className="h-1/2 w-1/4 rounded-[4px] bg-[#E4E4E7]" />
        <div className="h-3/4 w-1/4 rounded-[4px] bg-[#FFE4E6]" />
      </div>
    </div>
  );
}

export function UploadZone({
  selectedFile,
  previewUrl,
  onFileSelect,
  onClearFile,
  onRunAudit,
}: UploadZoneProps) {
  const inputId = useId();
  const errorId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const validateAndSelect = useCallback(
    (file: File | undefined) => {
      if (!file) return;

      if (!isAllowedMimeType(file.type)) {
        setFileError(
          `Unsupported file format (${file.type || "unknown"}). Use PNG, JPEG, or WebP.`,
        );
        return;
      }

      if (file.size === 0) {
        setFileError("Selected file is empty.");
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setFileError(
          `File exceeds the 4 MB limit (${formatFileSize(file.size)}).`,
        );
        return;
      }

      setFileError(null);
      setDimensions(null);
      onFileSelect(file);
    },
    [onFileSelect],
  );

  // Support Ctrl+V / Cmd+V screenshot paste from clipboard
  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const pasted = item.getAsFile();
          if (pasted) {
            event.preventDefault();
            validateAndSelect(pasted);
            break;
          }
        }
      }
    }

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [validateAndSelect]);

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    validateAndSelect(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setIsDragging(false);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    validateAndSelect(event.dataTransfer.files?.[0]);
  }

  async function handleSampleClick(preset: SampleUiPreset) {
    if (loadingSampleId) return;
    setFileError(null);
    setLoadingSampleId(preset.id);

    try {
      const pngFile = await renderSampleToPngFile(preset);
      setDimensions({ width: preset.width, height: preset.height });
      onFileSelect(pngFile);
      onRunAudit(pngFile);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not load that sample screen.";
      setFileError(message);
    } finally {
      setLoadingSampleId(null);
    }
  }

  return (
    <div className="flex flex-col gap-12">
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept={ALLOWED_MIME_TYPES.join(",")}
        onChange={handleInputChange}
        className="sr-only"
        aria-describedby={fileError ? errorId : undefined}
      />

      {/* Centered Editorial Hero + Primary Upload Stage */}
      <section
        className="flex flex-col items-center gap-8 text-center"
        aria-label="Screenshot upload bench"
      >
        <div className="flex max-w-2xl flex-col items-center gap-3">
          <h1 className="font-headline text-[28px] leading-[34px] font-semibold tracking-[-0.02em] text-[#18181B] text-balance sm:text-[36px] sm:leading-[42px]">
            Screenshot Accessibility &amp; UX Audit
          </h1>
          <p className="text-[16px] leading-[24px] text-[#52525B] text-pretty">
            Upload or paste a UI screenshot to inspect contrast ratios,
            hierarchy, typography, and Tailwind fixes.
          </p>
        </div>

        {/* Integrated Studio Dropzone Frame */}
        <div className="w-full max-w-4xl overflow-hidden rounded-[12px] border border-[#E4E4E7] bg-white shadow-sm">
          {/* Bench Utility Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] bg-[#F4F4F5] px-6 py-3">
            <div className="flex items-center gap-2">
              <Monitor
                className="h-[18px] w-[18px] text-[#9F1239]"
                aria-hidden="true"
              />
              <span className="font-mono text-xs font-medium tabular-nums text-[#52525B]">
                PNG · JPEG · WebP · Max 4 MB
              </span>
            </div>
            <div className="inline-flex items-center gap-2">
              <span className="text-[13px] text-[#52525B]">
                Paste from clipboard:
              </span>
              <kbd className="rounded-[6px] border border-[#E4E4E7] bg-white px-2 py-1 font-mono text-xs font-medium text-[#18181B]">
                ⌘V
              </kbd>
              <span className="text-[13px] text-[#52525B]">/</span>
              <kbd className="rounded-[6px] border border-[#E4E4E7] bg-white px-2 py-1 font-mono text-xs font-medium text-[#18181B]">
                Ctrl+V
              </kbd>
            </div>
          </div>

          {/* Interactive Dot-Grid Dropzone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`bench-dot-grid m-4 flex min-h-[280px] flex-col items-center justify-center gap-4 rounded-[8px] border-2 border-dashed px-6 py-8 text-center transition-colors duration-150 ${
              isDragging
                ? "border-[#9F1239] bg-[#FFE4E6]/40"
                : "border-[#E4E4E7] bg-[#F4F4F5]/70 hover:border-[#9F1239]"
            }`}
          >
            {!selectedFile || !previewUrl ? (
              <>
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#E4E4E7] bg-white text-[#9F1239] shadow-sm"
                  aria-hidden="true"
                >
                  <FileUp className="h-5 w-5" />
                </div>

                <div className="flex max-w-md flex-col items-center gap-1">
                  <h2 className="text-[18px] leading-[26px] font-semibold tracking-[-0.01em] text-[#18181B]">
                    Drop a screenshot here, or browse
                  </h2>
                  <p className="text-[14px] leading-[21px] text-[#52525B] text-pretty">
                    Inspect contrast, spacing, and label clarity in seconds.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-[#9F1239] px-6 py-2.5 text-[14px] font-semibold text-white transition-colors duration-150 hover:bg-[#881337] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
                >
                  <ImagePlus className="h-[18px] w-[18px]" aria-hidden="true" />
                  <span>Select Screenshot</span>
                </button>
              </>
            ) : (
              <div className="flex w-full max-w-2xl flex-col items-center gap-4">
                <div className="w-full overflow-hidden rounded-[8px] border border-[#E4E4E7] bg-white p-2 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={`Preview of ${selectedFile.name}`}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth && img.naturalHeight) {
                        setDimensions({
                          width: img.naturalWidth,
                          height: img.naturalHeight,
                        });
                      }
                    }}
                    className="mx-auto max-h-[300px] w-auto rounded-[6px] object-contain"
                  />
                </div>

                <div
                  role="status"
                  className="flex w-full flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#4338CA]/35 bg-[#EEF2FF] px-4 py-2.5 text-left text-[#312E81]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <FileCheck2
                      className="h-[18px] w-[18px] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate text-[13px] font-medium">
                      Ready to audit: {selectedFile.name}
                    </span>
                    <span className="hidden font-mono text-[11px] tabular-nums opacity-80 sm:inline">
                      ({formatFileSize(selectedFile.size)}
                      {dimensions
                        ? ` · ${dimensions.width}×${dimensions.height}`
                        : ""}
                      )
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="cursor-pointer text-xs font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4338CA]"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFileError(null);
                        setDimensions(null);
                        onClearFile();
                      }}
                      className="cursor-pointer text-xs font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4338CA]"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onRunAudit()}
                    className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-[#9F1239] px-6 py-2.5 text-[14px] font-semibold text-white transition-colors duration-150 hover:bg-[#881337] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Run Audit</span>
                  </button>
                </div>
              </div>
            )}

            {fileError && (
              <div
                id={errorId}
                role="alert"
                className="flex w-full max-w-md items-center gap-2 rounded-[8px] border border-[#BA1A1A]/35 bg-[#FFDAD6] px-3.5 py-2.5 text-left text-xs font-medium text-[#93000A]"
              >
                <AlertCircle
                  className="h-4 w-4 shrink-0 text-[#BA1A1A]"
                  aria-hidden="true"
                />
                <span>{fileError}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Horizontal 3-Column Sample Screens Showcase */}
      <section className="flex flex-col gap-4" aria-label="Sample screens">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B]">
            Or Start From a Sample Screen
          </h2>
          <span className="font-mono text-xs font-medium tabular-nums text-[#52525B]">
            3 presets
          </span>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
          {SAMPLE_UI_PRESETS.map((sample) => {
            const isLoadingSample = loadingSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleSampleClick(sample)}
                disabled={loadingSampleId !== null}
                className="group relative flex h-full cursor-pointer flex-col justify-between gap-4 rounded-[12px] border border-[#E4E4E7] bg-white p-4 text-left transition-colors duration-150 hover:border-[#9F1239] hover:bg-[#F4F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239] disabled:opacity-60"
              >
                <div className="flex w-full flex-col gap-3">
                  <div className="relative">
                    <SampleWireframe presetId={sample.id} />
                    {isLoadingSample && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-[#18181B]/45 text-white">
                        <Loader2
                          className="h-5 w-5 animate-spin"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <h3 className="text-[15px] leading-[22px] font-semibold tracking-[-0.005em] text-[#18181B]">
                      {sample.name}
                    </h3>
                    <p className="text-[13px] leading-[19px] text-[#52525B]">
                      {sample.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex w-full items-center justify-between border-t border-[#E4E4E7] pt-2.5">
                  <span className="font-mono text-xs font-medium text-[#52525B]">
                    Inspect sample
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-[#52525B] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#9F1239]"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Horizontal 4-Column Audit Criteria Strip */}
      <section
        className="rounded-[12px] border border-[#E4E4E7] bg-white p-6"
        aria-label="What gets checked"
      >
        <header className="mb-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-[#52525B]">
            What Gets Checked
          </h2>
        </header>

        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CHECKLIST_ITEMS.map((item) => (
            <li key={item.label} className="flex items-center gap-3">
              <CheckCircle2
                className="h-5 w-5 shrink-0 text-[#0F766E]"
                aria-hidden="true"
              />
              <div className="flex flex-col">
                <span className="text-[15px] leading-[22px] font-semibold tracking-[-0.005em] text-[#18181B]">
                  {item.label}
                </span>
                <span
                  className={`text-[13px] leading-[19px] text-[#52525B] ${
                    item.tabular ? "tabular-nums" : ""
                  }`}
                >
                  {item.detail}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
