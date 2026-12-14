"use client";

import { useId, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  FileImage,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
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
  svgToDataUrl,
} from "@/lib/samples";

interface UploadZoneProps {
  selectedFile: File | null;
  previewUrl: string | null;
  onFileSelect: (file: File) => void;
  onClearFile: () => void;
  onRunAudit: (fileOverride?: File) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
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

  function validateAndSelect(file: File | undefined) {
    if (!file) return;

    if (!isAllowedMimeType(file.type)) {
      setFileError(
        `Unsupported file format (${file.type || "unknown"}). Please pick a PNG, JPEG, or WebP image.`,
      );
      return;
    }

    if (file.size === 0) {
      setFileError("That file appears to be empty. Please choose a valid image.");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFileError(
        `File is too large (${formatFileSize(file.size)}). Keep screenshots under 4 MB.`,
      );
      return;
    }

    setFileError(null);
    onFileSelect(file);
  }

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
    <div className="space-y-8">
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept={ALLOWED_MIME_TYPES.join(",")}
        onChange={handleInputChange}
        className="sr-only"
        aria-describedby={fileError ? errorId : undefined}
      />

      {!selectedFile || !previewUrl ? (
        <section aria-labelledby="upload-heading" className="space-y-4">
          <h2 id="upload-heading" className="sr-only">
            Upload UI Screenshot
          </h2>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative rounded-2xl border-2 border-dashed bg-white p-8 text-center transition-colors sm:p-12 ${
              isDragging
                ? "border-zinc-900 bg-zinc-100/70"
                : "border-zinc-300 hover:border-zinc-400"
            }`}
          >
            <div className="mx-auto flex max-w-md flex-col items-center">
              <div
                aria-hidden="true"
                className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 shadow-xs"
              >
                <UploadCloud className="h-6 w-6" />
              </div>

              <p className="text-base font-semibold text-zinc-900">
                Drop a UI screenshot here
              </p>
              <p className="mt-1.5 text-sm text-zinc-600">
                PNG, JPEG, or WebP up to 4 MB. Works well with landing pages,
                forms, pricing cards, or dashboards.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                >
                  <FileImage className="h-4 w-4" aria-hidden="true" />
                  Browse Files
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="preview-heading"
          className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs"
        >
          <div className="flex flex-col gap-3 border-b border-zinc-200 bg-zinc-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2
                id="preview-heading"
                className="truncate text-sm font-semibold text-zinc-900"
              >
                {selectedFile.name}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-600">
                {selectedFile.type} · {formatFileSize(selectedFile.size)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
              >
                Change Image
              </button>
              <button
                type="button"
                onClick={() => {
                  setFileError(null);
                  onClearFile();
                }}
                aria-label="Remove selected image"
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
          </div>

          <div className="bg-zinc-100/70 p-4 sm:p-6">
            <div className="mx-auto max-h-[420px] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={`Preview of ${selectedFile.name}`}
                className="mx-auto max-h-[418px] w-auto object-contain"
              />
            </div>
          </div>

          <div className="flex flex-col items-stretch justify-between gap-3 border-t border-zinc-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-xs text-zinc-600">
              Checks color contrast, typography, layout spacing, and WCAG 2.1 AA
              accessibility.
            </p>
            <button
              type="button"
              onClick={() => onRunAudit()}
              className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Run AI Audit
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {fileError && (
        <div
          id={errorId}
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{fileError}</span>
        </div>
      )}

      <section aria-labelledby="samples-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            id="samples-heading"
            className="text-sm font-semibold text-zinc-900"
          >
            Try a Sample
          </h2>
          <span className="text-xs text-zinc-500">
            Click any mockup to run an instant audit
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {SAMPLE_UI_PRESETS.map((sample) => {
            const isLoadingSample = loadingSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleSampleClick(sample)}
                disabled={loadingSampleId !== null}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-left shadow-2xs transition hover:border-zinc-400 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:opacity-60"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-zinc-200 bg-zinc-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={svgToDataUrl(sample.svgMarkup)}
                    alt={`${sample.name} sample preview`}
                    width={sample.width}
                    height={sample.height}
                    className="h-full w-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                  {isLoadingSample && (
                    <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/50 text-white">
                      <Loader2
                        className="h-5 w-5 animate-spin"
                        aria-hidden="true"
                      />
                    </div>
                  )}
                </div>
                <div className="p-3.5">
                  <p className="text-sm font-semibold text-zinc-900 group-hover:text-zinc-950">
                    {sample.name}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-600">
                    {sample.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
