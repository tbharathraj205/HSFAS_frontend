"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { StudentPortalHeader } from "./StudentPortalHeader";
import { RegistrationStepper } from "./RegistrationStepper";
import { GuidedFaceCapture } from "./GuidedFaceCapture";
import {
  useStudentRegistration,
  type CapturedPosePhoto,
} from "@/context/StudentRegistrationContext";
import { studentRegistrationService } from "@/services/studentRegistrationService";
import type {
  PoseType,
  RejectionDetailsResponse,
  ValidateConsistencyResponse,
  ValidatePhotoResponse,
} from "@/types/studentRegistration";

export function ResubmitPhotosFlow({ token }: { token: string | null }) {
  const router = useRouter();
  const { setVerifiedSession, setSubmissionStatus } = useStudentRegistration();

  const [details, setDetails] = useState<RejectionDetailsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [photos, setPhotos] = useState<
    Partial<Record<PoseType, CapturedPosePhoto>>
  >({});
  const [consistency, setConsistency] =
    useState<ValidateConsistencyResponse | null>(null);
  const [activePhotoNum, setActivePhotoNum] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  useEffect(() => {
    if (!token) {
      setLoadError("No resubmission token was provided in this link.");
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    studentRegistrationService
      .getRejectionDetails(token)
      .then((res) => {
        if (!cancelled) setDetails(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "This resubmission link is invalid or has expired."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSetPosePhoto = useCallback(
    (pose: PoseType, photo: CapturedPosePhoto) => {
      if (photo.previewUrl.startsWith("blob:")) {
        previewUrlsRef.current.push(photo.previewUrl);
      }
      setPhotos((prev) => {
        const existing = prev[pose];
        if (existing && existing.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(existing.previewUrl);
        }
        return { ...prev, [pose]: photo };
      });
      setConsistency(null);
    },
    []
  );

  const handleSetPoseValidation = useCallback(
    (
      pose: PoseType,
      validation: ValidatePhotoResponse | null,
      isValidating: boolean
    ) => {
      setPhotos((prev) => {
        const current = prev[pose];
        if (!current) return prev;
        return {
          ...prev,
          [pose]: { ...current, validation, isValidating },
        };
      });
    },
    []
  );

  const handleClearPosePhoto = useCallback((pose: PoseType) => {
    setPhotos((prev) => {
      const existing = prev[pose];
      if (existing && existing.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(existing.previewUrl);
      }
      const next = { ...prev };
      delete next[pose];
      return next;
    });
    setConsistency(null);
  }, []);

  async function handleResubmit() {
    if (!token || !details) return;
    const front = photos.front?.file;
    const left = photos.left?.file;
    const right = photos.right?.file;
    if (!front || !left || !right) return;

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const updatedStatus = await studentRegistrationService.resubmitRegistration({
        token,
        photos: { front, left, right },
      });
      if (updatedStatus.registrationToken) {
        setVerifiedSession(
          updatedStatus.student.email,
          updatedStatus.registrationToken
        );
      }
      setSubmissionStatus(updatedStatus);
      router.push("/register/status");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to resubmit photos."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <StudentPortalHeader
        subtitle={`Photo Resubmission (Photo ${activePhotoNum} of 3)`}
      />
      <RegistrationStepper currentStep={3} />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-4 py-5 sm:px-6 lg:py-8">
        {isLoading ? (
          <Card className="flex flex-col items-center justify-center p-10 text-center">
            <LoadingSpinner size={28} className="text-brand-blue" />
            <p className="mt-3 text-sm font-medium text-surface-muted">
              Loading resubmission details...
            </p>
          </Card>
        ) : loadError || !details || !token ? (
          <ErrorState
            title="Invalid Resubmission Link"
            message={
              loadError ??
              "This resubmission link is invalid or has already been used."
            }
            onRetry={() => router.replace("/register/verify")}
            retryLabel="Go to Student Portal"
          />
        ) : (
          <>
            <Card className="border-danger/30 bg-danger-light/60 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block rounded-full bg-danger px-2.5 py-0.5 text-[11px] font-bold text-white">
                    Action Required
                  </span>
                  <h2 className="mt-2 text-base font-extrabold text-navy">
                    Retake All 3 Registration Photos
                  </h2>
                </div>
              </div>
              <p className="mt-1 text-xs font-semibold text-navy/80">
                {details.student.rollNumber} &bull; {details.student.fullName}{" "}
                &bull; {details.student.department} {details.student.year} -{" "}
                {details.student.section}
              </p>
              <div className="mt-2.5 rounded-xl border border-danger/25 bg-white px-3 py-2.5 text-xs text-navy">
                <p className="font-bold text-danger">Rejection Reason:</p>
                <p className="mt-0.5 leading-relaxed">
                  {details.rejectionReason}
                </p>
              </div>
              <p className="mt-2 text-[11px] font-medium text-surface-muted">
                Verified via resubmission link — email OTP verification is not
                required again.
              </p>
            </Card>

            <GuidedFaceCapture
              registrationToken={token}
              photos={photos}
              consistency={consistency}
              onSetPosePhoto={handleSetPosePhoto}
              onSetPoseValidation={handleSetPoseValidation}
              onClearPosePhoto={handleClearPosePhoto}
              onSetConsistency={setConsistency}
              onSubmit={handleResubmit}
              isSubmitting={isSubmitting}
              submitError={submitError}
              submitLabel="Resubmit All 3 Photos"
              onActivePoseChange={setActivePhotoNum}
            />
          </>
        )}
      </main>
    </div>
  );
}
