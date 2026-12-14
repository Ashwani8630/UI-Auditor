"use client";

import { useEffect, useId, useRef } from "react";
import {
  ArrowRight,
  Clock,
  FileImage,
  Trash2,
  X,
} from "lucide-react";
import { formatHistoryDate, type AuditHistoryItem } from "@/lib/history";

interface HistoryDialogProps {
  open: boolean;
  items: AuditHistoryItem[];
  onClose: () => void;
  onSelect: (item: AuditHistoryItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

function getScoreBadgeClasses(score: number): string {
  if (score < 50) {
    return "border-[#BA1A1A]/30 bg-[#FFDAD6] text-[#93000A]";
  }
  if (score < 80) {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  return "border-[#0F766E]/30 bg-[#CCFBF1] text-[#115E59]";
}

export function HistoryDialog({
  open,
  items,
  onClose,
  onSelect,
  onDelete,
  onClearAll,
}: HistoryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={handleBackdropClick}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-[12px] border border-[#E4E4E7] bg-white p-0 text-[#18181B] shadow-2xl backdrop:bg-[#18181B]/60"
    >
      <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#F4F4F5] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <Clock className="h-4 w-4 text-[#9F1239]" aria-hidden="true" />
          <h2 id={titleId} className="text-[15px] font-semibold text-[#18181B]">
            Audit History
          </h2>
          <span className="rounded-[6px] border border-[#E4E4E7] bg-white px-2 py-0.5 font-mono text-xs tabular-nums text-[#52525B]">
            {items.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="cursor-pointer rounded-[6px] border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-[#52525B] transition-colors hover:border-[#BA1A1A]/40 hover:bg-[#FFDAD6]/50 hover:text-[#93000A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
            >
              Clear All
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audit history"
            className="inline-flex min-h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-[6px] border border-[#E4E4E7] bg-white text-[#52525B] hover:bg-[#EFEFF1] hover:text-[#18181B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="max-h-[70vh] overflow-y-auto p-4">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div
              className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]"
              aria-hidden="true"
            >
              <Clock className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[#18181B]">
              No saved audits yet
            </p>
            <p className="mt-1 max-w-xs text-xs text-[#52525B]">
              Completed screenshot audits are automatically saved here in your
              browser&apos;s local storage.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {items.map((item) => {
              const criticalCount = item.report.issues.filter(
                (i) => i.severity === "Critical",
              ).length;
              const warningCount = item.report.issues.filter(
                (i) => i.severity === "Warning",
              ).length;

              return (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-[10px] border border-[#E4E4E7] bg-white p-2.5 transition-colors hover:border-[#9F1239]/50 hover:bg-[#FAFAFA]"
                >
                  <button
                    type="button"
                    onClick={() => onSelect(item)}
                    className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
                  >
                    <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-[#E4E4E7] bg-[#F4F4F5]">
                      {item.thumbnailDataUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.thumbnailDataUrl}
                          alt={`Saved preview for ${item.fileName}`}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <FileImage
                          className="h-5 w-5 text-[#71717A]"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-mono text-xs font-semibold text-[#18181B]">
                          {item.fileName}
                        </span>
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${getScoreBadgeClasses(
                            item.report.overallScore,
                          )}`}
                        >
                          {item.report.overallScore}/100
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-1 text-xs text-[#52525B]">
                        {item.report.summary}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-[#71717A]">
                        <span>{formatHistoryDate(item.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.report.issues.length} issues</span>
                        {criticalCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#93000A]">
                              {criticalCount} critical
                            </span>
                          </>
                        )}
                        {warningCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-700">
                              {warningCount} warning
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#71717A] transition-transform group-hover:translate-x-0.5 group-hover:text-[#9F1239]"
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label={`Delete ${item.fileName} from history`}
                    className="inline-flex min-h-[32px] min-w-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-transparent text-[#71717A] transition-colors hover:border-[#BA1A1A]/30 hover:bg-[#FFDAD6]/60 hover:text-[#93000A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BA1A1A]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </dialog>
  );
}
