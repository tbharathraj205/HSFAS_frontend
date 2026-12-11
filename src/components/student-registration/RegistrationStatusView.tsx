"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { StudentPortalHeader } from "./StudentPortalHeader";
import { RegistrationStepper } from "./RegistrationStepper";
import { useStudentRegistration } from "@/context/StudentRegistrationContext";
import { studentRegistrationService } from "@/services/studentRegistrationService";
import type {
  RegistrationStatusResponse,
  TimelineStepState,
} from "@/types/studentRegistration";
import { cx } from "@/lib/utils";

function TimelineNode({ state }: { state: TimelineStepState }) {
  if (state === "completed") {
    return (
      <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success text-white">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <path
            d="M5 13l4 4L19 7"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }
  if (state === "current") {
    return (
      <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-gold bg-white">
        <span className="h-2.5 w-2.5 rounded-full bg-gold" />
      </span>
    );
  }
  if (state === "rejected") {
    return (
      <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-danger text-xs font-bold text-white">
        !
      </span>
    );
  }
  return (
    <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-border">
      <span className="h-2.5 w-2.5 rounded-full bg-surface-muted/60" />
    </span>
  );
}

export function RegistrationStatusView() {
  const router = useRouter();
  const {
    isHydrated,
    registrationToken,
    submissionStatus,
    setSubmissionStatus,
    resetRegistration,
  } = useStudentRegistration();

  const [statusData, setStatusData] =
    useState<RegistrationStatusResponse | null>(submissionStatus);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSimulatingReject, setIsSimulatingReject] = useState(false);

  useEffect(() => {
    if (submissionStatus) {
      setStatusData(submissionStatus);
    }
  }, [submissionStatus]);

  const refreshStatus = useCallback(
    async (silent = false) => {
      if (!registrationToken) return;
      if (!silent && !statusData) {
        setIsLoading(true);
      } else if (!silent) {
        setIsRefreshing(true);
      }
      try {
        const res = await studentRegistrationService.getRegistrationStatus(
          registrationToken
        );
        setStatusData(res);
        setSubmissionStatus(res);
        setError(null);
      } catch (err) {
        if (!statusData) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load registration status."
          );
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [registrationToken, statusData, setSubmissionStatus]
  );

  useEffect(() => {
    if (!isHydrated) return;

    if (!registrationToken && !submissionStatus) {
      router.replace("/register/verify");
      return;
    }

    if (registrationToken) {
      refreshStatus(false);
    }
    // Fetch fresh backend state once on mount/hydration or token change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, registrationToken]);

  useEffect(() => {
    if (!isHydrated || !registrationToken) return;
    const current = statusData?.status;
    if (current !== "PENDING_REVIEW" && current !== "APPROVED") return;

    const timer = window.setInterval(() => {
      refreshStatus(true);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isHydrated, registrationToken, statusData?.status, refreshStatus]);

  async function handleSimulateRejection() {
    if (!registrationToken || !studentRegistrationService.simulateTeamRejection) {
      return;
    }
    setIsSimulatingReject(true);
    try {
      await studentRegistrationService.simulateTeamRejection(
        registrationToken,
        "Left profile photo was slightly blurred and glasses obscured eye landmarks. Please retake all three photos."
      );
      const updated = await studentRegistrationService.getRegistrationStatus(
        registrationToken
      );
      setStatusData(updated);
      setSubmissionStatus(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not simulate rejection."
      );
    } finally {
      setIsSimulatingReject(false);
    }
  }

  if (!isHydrated || (!statusData && isLoading)) {
    return (
      <div className="flex flex-1 flex-col">
        <StudentPortalHeader subtitle="Registration Status" />
        <RegistrationStepper
          currentStep={4}
          useGenericStepNamesForCompleted={true}
        />
        <div className="flex flex-1 items-center justify-center p-6">
          <LoadingSpinner size={28} className="text-brand-blue" />
        </div>
      </div>
    );
  }

  if (error || !statusData) {
    return (
      <div className="flex flex-1 flex-col">
        <StudentPortalHeader subtitle="Registration Status" />
        <RegistrationStepper
          currentStep={4}
          useGenericStepNamesForCompleted={true}
        />
        <div className="p-5">
          <ErrorState
            title="Status Unavailable"
            message={error ?? "No submitted registration was found."}
            onRetry={() => router.replace("/register/verify")}
            retryLabel="Return to Registration"
          />
        </div>
      </div>
    );
  }

  const isRejected = statusData.status === "REJECTED";
  const isApproved =
    statusData.status === "APPROVED" || statusData.status === "EMBEDDED";

  return (
    <div className="flex flex-1 flex-col">
      <StudentPortalHeader subtitle="Registration Status" />
      <RegistrationStepper
        currentStep={4}
        useGenericStepNamesForCompleted={true}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 lg:py-8">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-7">
        {/* Status Summary Card */}
        <Card className="p-5 text-center">
          <div className="flex justify-center">
            <span
              className={cx(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold",
                isRejected
                  ? "bg-danger-light text-danger"
                  : isApproved
                  ? "bg-success-light text-success"
                  : "bg-gold-light/60 text-amber-800"
              )}
            >
              {isRejected
                ? "Rejected — Action Required"
                : isApproved
                ? statusData.status === "EMBEDDED"
                  ? "Face Profile Embedded"
                  : "Approved & Queued"
                : "Pending Team Verification"}
            </span>
          </div>

          <h2 className="mt-3 text-[20px] font-extrabold text-navy">
            {isRejected
              ? "Photo Resubmission Required"
              : isApproved
              ? "Registration Approved!"
              : "Registration Submitted Successfully!"}
          </h2>

          <p className="mt-1 text-xs font-medium text-surface-muted">
            {statusData.student.rollNumber} &bull;{" "}
            {statusData.student.fullName} &bull; {statusData.student.department}{" "}
            {statusData.student.year} - {statusData.student.section}
          </p>

          <div
            className={cx(
              "mt-3.5 rounded-xl border px-3 py-2 text-xs font-semibold",
              isRejected
                ? "border-danger/30 bg-danger-light text-danger text-left"
                : "border-success/30 bg-success-light text-success"
            )}
          >
            {isRejected ? (
              <>
                <p className="font-bold">Team Review Reason:</p>
                <p className="mt-0.5 font-normal text-navy">
                  {statusData.rejectionReason}
                </p>
              </>
            ) : (
              <span>&#10003; {statusData.precheckSummary.message}</span>
            )}
          </div>

          {isRejected && statusData.resubmitToken && (
            <div className="mt-3.5">
              <Link
                href={`/register/resubmit/${encodeURIComponent(
                  statusData.resubmitToken
                )}`}
                className="inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-b from-brand-blue to-brand-blue-dark px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-blue/30"
              >
                Retake All 3 Photos &rarr;
              </Link>
            </div>
          )}

          {registrationToken &&
            (statusData.status === "PENDING_REVIEW" ||
              statusData.status === "APPROVED") && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => refreshStatus(false)}
                  disabled={isRefreshing}
                  className="text-xs font-bold text-brand-blue hover:underline disabled:opacity-50"
                >
                  {isRefreshing ? "Checking status..." : "Refresh Status"}
                </button>
              </div>
            )}
        </Card>

        {/* Captured Photos Card (Strictly 3 poses) */}
        <Card className="p-4 sm:p-5">
          <h3 className="text-[15px] font-extrabold text-navy">
            Captured Photos
          </h3>

          {statusData.photos.length === 0 ? (
            <p className="mt-2 text-xs text-surface-muted">
              No preview thumbnails stored for this status record.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {statusData.photos.map((photo) => (
                <div key={photo.pose} className="flex flex-col items-center">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-surface-border bg-surface">
                    {photo.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photo.previewUrl}
                        alt={`${photo.label} submitted photo`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[11px] text-surface-muted">
                        Saved
                      </div>
                    )}
                    <span
                      className={cx(
                        "absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-white shadow",
                        isRejected ? "bg-danger" : "bg-success"
                      )}
                    >
                      {isRejected ? (
                        <span className="text-[11px] font-bold">!</span>
                      ) : (
                        <svg
                          width="11"
                          height="11"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <path
                            d="M5 13l4 4L19 7"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>
                  </div>
                  <span className="mt-1.5 text-xs font-semibold text-navy">
                    {photo.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
          </div>

          <div className="space-y-4 lg:col-span-5">
        {/* Verification Timeline Card */}
        <Card className="p-4 sm:p-5">
          <h3 className="text-[15px] font-extrabold text-navy">
            Verification Timeline
          </h3>

          <ol className="mt-3.5 space-y-4">
            {statusData.timeline.map((step, index) => {
              const isLast = index === statusData.timeline.length - 1;
              return (
                <li key={step.id} className="relative flex items-start gap-3">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={cx(
                        "absolute left-[11px] top-6 h-[calc(100%+4px)] w-[2px]",
                        step.state === "completed"
                          ? "bg-success/60"
                          : "bg-surface-border"
                      )}
                    />
                  )}
                  <TimelineNode state={step.state} />
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p
                      className={cx(
                        "text-[13.5px] font-bold leading-snug",
                        step.state === "pending"
                          ? "text-surface-muted"
                          : step.state === "rejected"
                          ? "text-danger"
                          : "text-navy"
                      )}
                    >
                      {step.title}
                    </p>
                    {step.subtitle && (
                      <p className="mt-0.5 text-xs text-surface-muted">
                        {step.subtitle}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>

        {/* Mock-only development controls (not rendered when real backend is active) */}
        {statusData.isSimulated && (
          <Card className="border-dashed border-brand-blue/35 bg-brand-blue-light/50 p-4">
            <p className="text-xs font-bold text-brand-blue">
              Mock Mode Testing Controls
            </p>
            <p className="mt-1 text-xs text-navy/75">
              These controls appear only with the mock adapter so you can test
              team rejection &amp; email-link resubmission without a backend.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {!isRejected &&
                registrationToken &&
                studentRegistrationService.simulateTeamRejection && (
                  <Button
                    type="button"
                    variant="outline"
                    isLoading={isSimulatingReject}
                    onClick={handleSimulateRejection}
                    className="py-2.5 text-xs"
                  >
                    Simulate Team Rejection &amp; Generate Resubmit Link
                  </Button>
                )}
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  resetRegistration();
                  router.push("/register");
                }}
                className="py-2.5 text-xs"
              >
                Start Fresh Registration Test
              </Button>
            </div>
          </Card>
        )}
          </div>
        </div>
      </main>
    </div>
  );
}
