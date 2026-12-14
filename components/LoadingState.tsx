"use client";

import { useEffect, useId, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

const AUDIT_STEPS = [
  { label: "Scanning layout & spacing", progress: 25 },
  { label: "Checking WCAG 2.1 AA contrast", progress: 52 },
  { label: "Reviewing labels & tap targets", progress: 76 },
  { label: "Writing Tailwind CSS fixes", progress: 92 },
] as const;

interface LoadingStateProps {
  fileName: string;
  previewUrl: string | null;
}

export function LoadingState({ fileName, previewUrl }: LoadingStateProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const progressId = useId();
  const headingId = useId();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStepIndex((prev) =>
        prev < AUDIT_STEPS.length - 1 ? prev + 1 : prev,
      );
    }, 1600);

    return () => window.clearInterval(timer);
  }, []);

  const currentStep = AUDIT_STEPS[stepIndex];

  return (
    <section
      aria-labelledby={headingId}
      className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr] lg:items-start"
    >
      <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-600">
            <Loader2
              className="h-3.5 w-3.5 animate-spin text-zinc-900 motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span>Auditing screenshot</span>
          </div>
          <h2 id={headingId} className="truncate font-mono text-xs font-semibold text-zinc-900">
            {fileName}
          </h2>
        </div>

        {previewUrl && (
          <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={`Thumbnail of ${fileName}`}
              className="max-h-44 w-full object-cover object-top"
            />
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-600">
            <label htmlFor={progressId} className="font-medium">
              {currentStep.label}...
            </label>
            <span className="font-mono tabular-nums">
              {currentStep.progress}%
            </span>
          </div>
          <progress
            id={progressId}
            className="audit-progress h-1.5 w-full"
            max={100}
            value={currentStep.progress}
          />
        </div>

        <ol className="space-y-2 border-t border-zinc-100 pt-3">
          {AUDIT_STEPS.map((step, idx) => {
            const isDone = idx < stepIndex;
            const isActive = idx === stepIndex;
            return (
              <li
                key={step.label}
                className={`flex items-center gap-2 text-xs ${
                  isActive
                    ? "font-medium text-zinc-900"
                    : isDone
                      ? "text-emerald-700"
                      : "text-zinc-400"
                }`}
              >
                {isDone ? (
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                ) : isActive ? (
                  <Loader2
                    className="h-3.5 w-3.5 shrink-0 animate-spin text-zinc-900 motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="mx-1 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-300"
                  />
                )}
                <span>{step.label}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <div aria-hidden="true" className="space-y-4">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="animate-pulse rounded-xl border border-zinc-200 bg-white p-5 motion-reduce:animate-none"
          >
            <div className="flex items-center gap-2">
              <div className="h-5 w-16 rounded border border-zinc-200 bg-zinc-100" />
              <div className="h-5 w-20 rounded border border-zinc-200 bg-zinc-100" />
            </div>
            <div className="mt-3 h-4 w-2/3 rounded bg-zinc-200" />
            <div className="mt-2 h-3.5 w-full rounded bg-zinc-100" />
            <div className="mt-4 h-16 w-full rounded-lg bg-zinc-900/10" />
          </div>
        ))}
      </div>
    </section>
  );
}
