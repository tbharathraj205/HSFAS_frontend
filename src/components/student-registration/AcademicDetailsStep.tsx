"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { StudentPortalHeader } from "./StudentPortalHeader";
import { RegistrationStepper } from "./RegistrationStepper";
import { useStudentRegistration } from "@/context/StudentRegistrationContext";
import { studentRegistrationService } from "@/services/studentRegistrationService";
import type { RosterStudentDetails } from "@/types/studentRegistration";

function SelectField({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-bold text-navy"
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          className="w-full appearance-none rounded-2xl border border-surface-border bg-white px-4 py-2.5 pr-9 text-[15px] font-medium text-navy outline-none transition-colors focus:border-brand-blue"
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-surface-muted">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="m6 9 6 6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </div>
    </div>
  );
}

export function AcademicDetailsStep() {
  const router = useRouter();
  const {
    isHydrated,
    verifiedEmail,
    registrationToken,
    rosterDetails,
    approvedOptions,
    confirmedDetails,
    setRosterData,
    updateConfirmedDetails,
  } = useStudentRegistration();

  const [formDetails, setFormDetails] = useState<RosterStudentDetails | null>(
    confirmedDetails ?? rosterDetails
  );
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSimulated, setIsSimulated] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;
    if (!registrationToken || !verifiedEmail) {
      router.replace("/register/verify");
      return;
    }

    if (rosterDetails && approvedOptions) {
      setFormDetails((prev) => prev ?? confirmedDetails ?? rosterDetails);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    studentRegistrationService
      .getRosterDetails(registrationToken)
      .then((res) => {
        if (cancelled) return;
        setRosterData(res.student, res.approvedOptions);
        setFormDetails(res.student);
        setIsSimulated(Boolean(res.isSimulated));
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Could not load academic details from the master roster."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isHydrated,
    registrationToken,
    verifiedEmail,
    rosterDetails,
    approvedOptions,
    confirmedDetails,
    setRosterData,
    router,
  ]);

  function handleContinue(e: FormEvent) {
    e.preventDefault();
    if (!formDetails) return;
    updateConfirmedDetails(formDetails);
    router.push("/register/photos");
  }

  if (!isHydrated || !registrationToken || !verifiedEmail) {
    return (
      <div className="flex flex-1 flex-col">
        <StudentPortalHeader subtitle="CSE Department Registration" />
        <RegistrationStepper currentStep={2} />
        <div className="flex flex-1 items-center justify-center p-6">
          <LoadingSpinner size={28} className="text-brand-blue" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <StudentPortalHeader subtitle="CSE Department Registration" />
      <RegistrationStepper currentStep={2} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5 sm:px-6 lg:py-10">
        {isLoading ? (
          <Card className="flex flex-col items-center justify-center p-10 text-center">
            <LoadingSpinner size={28} className="text-brand-blue" />
            <p className="mt-3 text-sm font-medium text-surface-muted">
              Loading your details from CSE Master Roster...
            </p>
          </Card>
        ) : loadError ? (
          <ErrorState
            title="Unable to Load Roster Details"
            message={loadError}
            onRetry={() => router.replace("/register/verify")}
            retryLabel="Back to Email Verification"
          />
        ) : formDetails && approvedOptions ? (
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success-light px-3.5 py-2 text-xs font-semibold text-success">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                className="shrink-0"
              >
                <path
                  d="M5 13l4 4L19 7"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="truncate">Verified: {verifiedEmail}</span>
            </div>

            <h2 className="mt-4 text-[20px] font-extrabold leading-snug text-navy">
              Confirm Academic Details
            </h2>
            <p className="mt-1 text-[13.5px] leading-relaxed text-surface-muted">
              Details loaded from CSE Department Master Roster.
              {isSimulated && " (Mock roster adapter)"}
            </p>

            <form onSubmit={handleContinue} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="roll-number"
                    className="mb-1 block text-sm font-bold text-navy"
                  >
                    Roll Number
                  </label>
                  <div className="flex items-center justify-between rounded-2xl border border-surface-border bg-surface px-4 py-2.5">
                    <input
                      id="roll-number"
                      type="text"
                      readOnly
                      value={formDetails.rollNumber}
                      aria-readonly="true"
                      className="w-full min-w-0 bg-transparent text-[15px] font-semibold text-navy outline-none cursor-default"
                    />
                    <span
                      className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-blue-light text-brand-blue"
                      title="Locked from Master Roster"
                      aria-label="Roll number locked"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                        <rect
                          x="5"
                          y="11"
                          width="14"
                          height="9"
                          rx="2"
                          fill="currentColor"
                          fillOpacity="0.2"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M8 11V8a4 4 0 1 1 8 0v3"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </div>
                </div>

                {approvedOptions.allowCustomName ? (
                  <div className="w-full">
                    <label
                      htmlFor="full-name"
                      className="mb-1 block text-sm font-bold text-navy"
                    >
                      Full Name
                    </label>
                    <input
                      id="full-name"
                      type="text"
                      required
                      value={formDetails.fullName}
                      onChange={(e) =>
                        setFormDetails((prev) =>
                          prev ? { ...prev, fullName: e.target.value } : prev
                        )
                      }
                      placeholder="Enter your full name as per ID card"
                      className="w-full rounded-2xl border border-surface-border bg-white px-4 py-2.5 text-[15px] font-medium text-navy outline-none transition-colors focus:border-brand-blue"
                    />
                  </div>
                ) : (
                  <SelectField
                    id="full-name"
                    label="Full Name"
                    value={formDetails.fullName}
                    options={approvedOptions.fullNames}
                    onChange={(fullName) =>
                      setFormDetails((prev) =>
                        prev ? { ...prev, fullName } : prev
                      )
                    }
                  />
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <SelectField
                  id="department"
                  label="Department"
                  value={formDetails.department}
                  options={approvedOptions.departments}
                  onChange={(department) =>
                    setFormDetails((prev) =>
                      prev ? { ...prev, department } : prev
                    )
                  }
                />
                <SelectField
                  id="year"
                  label="Year"
                  value={formDetails.year}
                  options={approvedOptions.years}
                  onChange={(year) =>
                    setFormDetails((prev) => (prev ? { ...prev, year } : prev))
                  }
                />
                <SelectField
                  id="section"
                  label="Section"
                  value={formDetails.section}
                  options={approvedOptions.sections}
                  onChange={(section) =>
                    setFormDetails((prev) => (prev ? { ...prev, section } : prev))
                  }
                />
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-brand-blue/20 bg-brand-blue-light px-3.5 py-3 text-xs leading-relaxed text-navy">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-brand-blue text-[10px] font-bold text-brand-blue">
                  i
                </span>
                <p>
                  Make sure your Roll Number and Section match your official
                  timetable before capturing photos.
                </p>
              </div>

              <Button type="submit" className="mt-1">
                Continue to Photo Capture &rarr;
              </Button>
            </form>
          </Card>
        ) : null}
      </main>
    </div>
  );
}
