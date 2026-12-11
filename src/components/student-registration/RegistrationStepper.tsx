"use client";

import { cx } from "@/lib/utils";

export type RegistrationStepNumber = 1 | 2 | 3 | 4;

interface StepDef {
  step: RegistrationStepNumber;
  label: string;
  completedLabel?: string;
}

const STEPS: StepDef[] = [
  { step: 1, label: "Verify Email", completedLabel: "Verify" },
  { step: 2, label: "Details", completedLabel: "Details" },
  { step: 3, label: "Photos", completedLabel: "Photos" },
  { step: 4, label: "Status", completedLabel: "Status" },
];

export function RegistrationStepper({
  currentStep,
  useGenericStepNamesForCompleted = false,
}: {
  currentStep: RegistrationStepNumber;
  useGenericStepNamesForCompleted?: boolean;
}) {
  return (
    <nav
      aria-label="Registration progress"
      className="border-b border-surface-border bg-white px-4 py-3.5 sm:px-6"
    >
      <ol className="mx-auto flex max-w-3xl items-start justify-between">
        {STEPS.map((item, idx) => {
          const isCompleted = item.step < currentStep;
          const isActive = item.step === currentStep;
          const isLast = idx === STEPS.length - 1;

          const displayLabel =
            isCompleted && useGenericStepNamesForCompleted
              ? `Step ${item.step}`
              : isCompleted && item.completedLabel
              ? item.completedLabel
              : item.label;

          return (
            <li
              key={item.step}
              className={cx(
                "flex flex-col items-center relative",
                !isLast && "flex-1"
              )}
            >
              <div className="flex w-full items-center">
                {idx > 0 && (
                  <div
                    className={cx(
                      "h-[2px] flex-1 transition-colors",
                      item.step <= currentStep
                        ? "bg-success"
                        : "bg-surface-border"
                    )}
                  />
                )}
                <div
                  className={cx(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                    isCompleted && "bg-success text-white",
                    isActive &&
                      (currentStep === 4
                        ? "bg-navy text-white ring-4 ring-navy/15"
                        : "bg-brand-blue text-white ring-4 ring-brand-blue/15"),
                    !isCompleted &&
                      !isActive &&
                      "bg-surface-border text-surface-muted"
                  )}
                  aria-current={isActive ? "step" : undefined}
                >
                  {isCompleted ? (
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M5 13l4 4L19 7"
                        stroke="currentColor"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    item.step
                  )}
                </div>
                {!isLast && (
                  <div
                    className={cx(
                      "h-[2px] flex-1 transition-colors",
                      isCompleted ? "bg-success" : "bg-surface-border"
                    )}
                  />
                )}
              </div>

              <span
                className={cx(
                  "mt-1.5 text-[11px] font-semibold leading-tight text-center",
                  isCompleted && "text-success",
                  isActive &&
                    (currentStep === 4 ? "text-navy font-bold" : "text-brand-blue font-bold"),
                  !isCompleted && !isActive && "text-surface-muted"
                )}
              >
                {displayLabel}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
