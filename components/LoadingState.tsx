"use client";

import { useEffect, useId, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

const AUDIT_STEPS = [
  { label: "Scanning layout & spacing...", progress: 25 },
  { label: "Checking WCAG 2.1 AA contrast...", progress: 52 },
  { label: "Reviewing text & tap targets...", progress: 76 },
  { label: "Writing Tailwind CSS fixes...", progress: 92 },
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
    }, 1700);

    return () => window.clearInterval(timer);
  }, []);

  const currentStep = AUDIT_STEPS[stepIndex];

  return (
    <section
      aria-labelledby={headingId}
      className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700">
            <Loader2
              className="h-3.5 w-3.5 animate-spin text-zinc-900 motion-reduce:animate-none"
              aria-hidden="true"
            />
            Reviewing screenshot
          </div>
          <h2 id={headingId} className="text-lg font-semibold text-zinc-900">
            {currentStep.label}
          </h2>
          <p className="text-sm text-zinc-600">
            Checking <span className="font-medium text-zinc-800">{fileName}</span>
          </p>
        </div>

        {previewUrl && (
          <div className="h-20 w-32 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={`Thumbnail of ${fileName}`}
              className="h-full w-full object-cover object-top"
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-zinc-600">
          <label htmlFor={progressId}>Audit progress</label>
          <span>{currentStep.progress}%</span>
        </div>
        <progress
          id={progressId}
          className="audit-progress h-2 w-full"
          max={100}
          value={currentStep.progress}
        />
      </div>

      <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {AUDIT_STEPS.map((step, idx) => {
          const isDone = idx < stepIndex;
          const isActive = idx === stepIndex;
          return (
            <li
              key={step.label}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                isActive
                  ? "border-zinc-900 bg-zinc-50 font-medium text-zinc-900"
                  : isDone
                    ? "border-emerald-200 bg-emerald-50/50 text-emerald-800"
                    : "border-zinc-200 bg-white text-zinc-500"
              }`}
            >
              {isDone ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
              ) : isActive ? (
                <Loader2
                  className="h-4 w-4 shrink-0 animate-spin text-zinc-900 motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-zinc-300"
                />
              )}
              <span>{step.label}</span>
            </li>
          );
        })}
      </ol>

      <div aria-hidden="true" className="grid grid-cols-1 gap-4 pt-2">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="animate-pulse rounded-xl border border-zinc-200 bg-zinc-50/60 p-5 motion-reduce:animate-none"
          >
            <div className="flex items-center gap-2">
              <div className="h-5 w-20 rounded-full bg-zinc-200" />
              <div className="h-5 w-24 rounded-full bg-zinc-200" />
            </div>
            <div className="mt-3 h-5 w-2/3 rounded bg-zinc-200" />
            <div className="mt-2 h-4 w-full rounded bg-zinc-200" />
            <div className="mt-4 h-16 w-full rounded-lg bg-zinc-200" />
          </div>
        ))}
      </div>
    </section>
  );
}
