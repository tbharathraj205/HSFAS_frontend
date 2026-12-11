"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { StudentPortalHeader } from "@/components/student-registration/StudentPortalHeader";
import { RegistrationStepper } from "@/components/student-registration/RegistrationStepper";
import { GuidedFaceCapture } from "@/components/student-registration/GuidedFaceCapture";
import { useStudentRegistration } from "@/context/StudentRegistrationContext";
import { studentRegistrationService } from "@/services/studentRegistrationService";

export default function RegisterPhotosPage() {
  const router = useRouter();
  const {
    isHydrated,
    registrationToken,
    confirmedDetails,
    photos,
    consistency,
    setPosePhoto,
    setPoseValidation,
    clearPosePhoto,
    setConsistency,
    setSubmissionStatus,
  } = useStudentRegistration();

  const [activePhotoNum, setActivePhotoNum] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!isHydrated) return;
    if (!registrationToken) {
      router.replace("/register/verify");
      return;
    }
    if (!confirmedDetails) {
      router.replace("/register/details");
    }
  }, [isHydrated, registrationToken, confirmedDetails, router]);

  async function handleSubmitRegistration() {
    if (!registrationToken || !confirmedDetails) return;
    const front = photos.front?.file;
    const left = photos.left?.file;
    const right = photos.right?.file;
    if (!front || !left || !right) return;

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const statusRes = await studentRegistrationService.submitRegistration({
        registrationToken,
        details: confirmedDetails,
        photos: { front, left, right },
      });
      setSubmissionStatus(statusRes);
      router.push("/register/status");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Failed to submit student registration."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isHydrated || !registrationToken || !confirmedDetails) {
    return (
      <div className="flex flex-1 flex-col">
        <StudentPortalHeader subtitle="Guided Face Capture (Photo 1 of 3)" />
        <RegistrationStepper currentStep={3} />
        <div className="flex flex-1 items-center justify-center p-6">
          <LoadingSpinner size={28} className="text-brand-blue" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <StudentPortalHeader
        subtitle={`Guided Face Capture (Photo ${activePhotoNum} of 3)`}
      />
      <RegistrationStepper currentStep={3} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 lg:py-8">
        <GuidedFaceCapture
          registrationToken={registrationToken}
          photos={photos}
          consistency={consistency}
          onSetPosePhoto={setPosePhoto}
          onSetPoseValidation={setPoseValidation}
          onClearPosePhoto={clearPosePhoto}
          onSetConsistency={setConsistency}
          onSubmit={handleSubmitRegistration}
          isSubmitting={isSubmitting}
          submitError={submitError}
          submitLabel="Submit Registration"
          onActivePoseChange={setActivePhotoNum}
        />
      </main>
    </div>
  );
}
