"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { studentRegistrationService } from "@/services/studentRegistrationService";
import {
  REQUIRED_POSES,
  type PoseType,
  type ValidateConsistencyResponse,
  type ValidatePhotoResponse,
} from "@/types/studentRegistration";
import type { CapturedPosePhoto } from "@/context/StudentRegistrationContext";
import { cx } from "@/lib/utils";

const MAX_RAW_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB cap before browser resize
const CLIENT_MAX_IMAGE_DIM = 1280;
const CLIENT_JPEG_QUALITY = 0.85;

async function prepareUploadImage(file: File): Promise<File> {
  if (file.size > MAX_RAW_UPLOAD_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`Image is too large (${mb} MB). Maximum allowed size is 10 MB.`);
  }
  if (file.type && !file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file (JPG, PNG, or WebP).");
  }

  let width = 0;
  let height = 0;
  let drawSource: CanvasImageSource | null = null;
  let cleanup = () => {};

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      width = bitmap.width;
      height = bitmap.height;
      drawSource = bitmap;
      cleanup = () => bitmap.close();
    } catch {
      drawSource = null;
    }
  }

  if (!drawSource) {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not read selected image file."));
        el.src = objectUrl;
      });
      width = img.naturalWidth;
      height = img.naturalHeight;
      drawSource = img;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  try {
    const maxSide = Math.max(width, height);
    const needsResize = maxSide > CLIENT_MAX_IMAGE_DIM;
    const needsCompress =
      needsResize || file.size > 400 * 1024 || file.type !== "image/jpeg";

    if (!needsCompress) {
      return file;
    }

    const scale = needsResize ? CLIENT_MAX_IMAGE_DIM / maxSide : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(drawSource, 0, 0, targetW, targetH);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", CLIENT_JPEG_QUALITY)
    );
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } finally {
    cleanup();
  }
}

const POSE_META: Record<
  PoseType,
  { number: number; shortLabel: string; instruction: string }
> = {
  front: {
    number: 1,
    shortLabel: "Front",
    instruction: "Pose 1 of 3: Look Straight Ahead (Front Profile)",
  },
  left: {
    number: 2,
    shortLabel: "Left",
    instruction: "Pose 2 of 3: Turn Face Slightly Left (~15°)",
  },
  right: {
    number: 3,
    shortLabel: "Right",
    instruction: "Pose 3 of 3: Turn Face Slightly Right (~15°)",
  },
};

export function GuidedFaceCapture({
  registrationToken,
  photos,
  consistency,
  onSetPosePhoto,
  onSetPoseValidation,
  onClearPosePhoto,
  onSetConsistency,
  onSubmit,
  isSubmitting,
  submitError,
  submitLabel = "Submit Registration",
  onActivePoseChange,
}: {
  registrationToken: string;
  photos: Partial<Record<PoseType, CapturedPosePhoto>>;
  consistency: ValidateConsistencyResponse | null;
  onSetPosePhoto: (pose: PoseType, photo: CapturedPosePhoto) => void;
  onSetPoseValidation: (
    pose: PoseType,
    validation: ValidatePhotoResponse | null,
    isValidating: boolean
  ) => void;
  onClearPosePhoto: (pose: PoseType) => void;
  onSetConsistency: (res: ValidateConsistencyResponse | null) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  submitError: string | null;
  submitLabel?: string;
  onActivePoseChange?: (poseNumber: number) => void;
}) {
  const [activePose, setActivePose] = useState<PoseType>("front");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [canSwitchCamera, setCanSwitchCamera] = useState(false);
  const [cameraState, setCameraState] = useState<
    "initializing" | "ready" | "error"
  >("initializing");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isCheckingConsistency, setIsCheckingConsistency] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraNeededRef = useRef<boolean>(true);

  const allThreeCaptured = useMemo(() => {
    return REQUIRED_POSES.every((pose) => Boolean(photos[pose]));
  }, [photos]);

  cameraNeededRef.current = !allThreeCaptured;

  useEffect(() => {
    onActivePoseChange?.(POSE_META[activePose].number);
  }, [activePose, onActivePoseChange]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: "user" | "environment") => {
      stopCamera();
      setCameraState("initializing");
      setCameraError(null);

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraState("error");
        setCameraError(
          "Live camera access is unavailable in this browser. You can upload a photo file for each pose instead."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (!cameraNeededRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === "videoinput");
          setCanSwitchCamera(videoInputs.length > 1);
        } catch {
          setCanSwitchCamera(false);
        }

        setCameraState("ready");
      } catch (err) {
        setCameraState("error");
        const msg =
          err instanceof Error && err.name === "NotAllowedError"
            ? "Camera permission was denied. Allow camera access and retry, or upload a photo file below."
            : "Could not access camera device. Retry camera or upload a photo file below.";
        setCameraError(msg);
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    if (allThreeCaptured) {
      stopCamera();
      return;
    }
    startCamera(facingMode);
    return () => {
      stopCamera();
    };
  }, [allThreeCaptured, facingMode, startCamera, stopCamera]);

  const activePhoto = photos[activePose];

  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!activePhoto && cameraState === "ready" && video && stream) {
      if (video.srcObject !== stream) {
        video.srcObject = stream;
      }
      if (video.paused) {
        video.play().catch(() => {});
      }
    }
  }, [activePhoto, activePose, cameraState]);

  const allThreeCapturedAndValid = useMemo(() => {
    return REQUIRED_POSES.every((pose) => {
      const p = photos[pose];
      return Boolean(p && !p.isValidating && p.validation?.valid);
    });
  }, [photos]);

  // Run cross-photo consistency check whenever all 3 photos are present & valid
  useEffect(() => {
    if (!allThreeCapturedAndValid) {
      return;
    }
    const front = photos.front?.file;
    const left = photos.left?.file;
    const right = photos.right?.file;
    if (!front || !left || !right) return;

    let cancelled = false;
    setIsCheckingConsistency(true);

    studentRegistrationService
      .validateConsistency({
        registrationToken,
        photos: { front, left, right },
      })
      .then((res) => {
        if (!cancelled) {
          onSetConsistency(res);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          onSetConsistency({
            consistent: false,
            mismatchedPoses: [],
            message:
              err instanceof Error
                ? err.message
                : "Could not verify cross-photo consistency.",
          });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsCheckingConsistency(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    allThreeCapturedAndValid,
    photos.front?.file,
    photos.left?.file,
    photos.right?.file,
    registrationToken,
    onSetConsistency,
  ]);

  const processCapturedFile = useCallback(
    async (pose: PoseType, file: File) => {
      const previewUrl = URL.createObjectURL(file);
      onSetPosePhoto(pose, {
        pose,
        file,
        previewUrl,
        validation: null,
        isValidating: true,
      });

      try {
        const validation = await studentRegistrationService.validatePhoto({
          registrationToken,
          pose,
          file,
        });
        onSetPoseValidation(pose, validation, false);

        // Advance to next uncaptured/invalid pose automatically if valid
        if (validation.valid) {
          const currentIndex = REQUIRED_POSES.indexOf(pose);
          const nextUnfinished = REQUIRED_POSES.find(
            (p, idx) =>
              idx > currentIndex && (!photos[p] || !photos[p]?.validation?.valid)
          );
          if (nextUnfinished) {
            setActivePose(nextUnfinished);
          }
        }
      } catch (err) {
        onSetPoseValidation(
          pose,
          {
            valid: false,
            pose,
            faceCount: 0,
            sharpnessOk: false,
            faceSizeOk: false,
            issues: ["INVALID_IMAGE"],
            message:
              err instanceof Error ? err.message : "Photo validation failed.",
          },
          false
        );
      }
    },
    [onSetPosePhoto, onSetPoseValidation, photos, registrationToken]
  );

  function handleCaptureFromCamera() {
    const video = videoRef.current;
    if (!video || cameraState !== "ready") return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (facingMode === "user") {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setUploadError(null);
        const file = new File([blob], `${activePose}-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        processCapturedFile(activePose, file);
      },
      "image/jpeg",
      CLIENT_JPEG_QUALITY
    );
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadError(null);
    try {
      const prepared = await prepareUploadImage(file);
      processCapturedFile(activePose, prepared);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not process selected image."
      );
    }
  }

  function handleSwitchCamera() {
    if (!canSwitchCamera) return;
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  }

  const activeValidation = activePhoto?.validation;
  const isReadyToSubmit =
    allThreeCapturedAndValid &&
    Boolean(consistency?.consistent) &&
    !isCheckingConsistency &&
    !isSubmitting;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6 lg:items-start">
      {/* Left Column: Pose Prompt + Live Camera Viewfinder + Controls */}
      <div className="space-y-3.5 lg:col-span-7">
        {/* Pose instruction pill */}
        <div className="rounded-2xl border border-brand-blue/35 bg-white px-4 py-2.5 text-center shadow-card">
          <p className="text-[13.5px] font-bold text-navy">
            {POSE_META[activePose].instruction}
          </p>
        </div>

        {/* Live camera viewfinder + controls card */}
        <Card className="p-3.5 sm:p-4">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-navy-dark">
          {/* Keep video always mounted so stream stays attached across pose advances & retakes */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={cx(
              "h-full w-full object-cover",
              facingMode === "user" && "-scale-x-100",
              (cameraState !== "ready" || Boolean(activePhoto)) &&
                "opacity-0 pointer-events-none"
            )}
          />

          {activePhoto ? (
            <div className="absolute inset-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePhoto.previewUrl}
                alt={`${POSE_META[activePose].shortLabel} profile preview`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => onClearPosePhoto(activePose)}
                className="absolute right-2.5 top-2.5 rounded-full bg-navy/80 px-3 py-1 text-xs font-semibold text-white hover:bg-navy"
              >
                Retake
              </button>
            </div>
          ) : (
            <>
              {/* Dashed face positioning oval guide */}
              {cameraState === "ready" && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <div className="h-[74%] w-[48%] rounded-[50%] border-2 border-dashed border-white/85 shadow-[0_0_0_999px_rgba(8,21,56,0.22)]" />
                </div>
              )}

              {cameraState === "initializing" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                  <LoadingSpinner size={28} />
                  <p className="mt-2 text-xs font-medium text-white/80">
                    Starting camera...
                  </p>
                </div>
              )}

              {cameraState === "error" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center text-white">
                  <p className="text-xs leading-relaxed text-white/85">
                    {cameraError}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => startCamera(facingMode)}
                      className="rounded-xl bg-brand-blue px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-blue-dark"
                    >
                      Retry Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25"
                    >
                      Upload Photo
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Validation badges overlaid at bottom of viewfinder */}
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex flex-wrap items-center justify-center gap-2">
            {activePhoto?.isValidating ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy/85 px-3 py-1 text-[11px] font-semibold text-white">
                <LoadingSpinner size={12} />
                Running validation...
              </span>
            ) : activeValidation ? (
              activeValidation.issues.includes("DUPLICATE_FACE") ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-danger/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                  ✕ Already Registered Face
                </span>
              ) : (
              <>
                <span
                  className={cx(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm",
                    activeValidation.faceCount === 1
                      ? "bg-success/95"
                      : "bg-danger/95"
                  )}
                >
                  {activeValidation.faceCount === 1
                    ? activeValidation.isSimulated
                      ? "✓ 1 Face (Mock Check)"
                      : "✓ 1 Face Detected"
                    : activeValidation.faceCount === 0
                    ? "✕ No Face Found"
                    : "✕ Multiple Faces"}
                </span>
                <span
                  className={cx(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm",
                    activeValidation.sharpnessOk && activeValidation.faceSizeOk
                      ? "bg-success/95"
                      : "bg-danger/95"
                  )}
                >
                  {activeValidation.sharpnessOk && activeValidation.faceSizeOk
                    ? activeValidation.isSimulated
                      ? "✓ Quality OK (Mock)"
                      : "✓ Sharpness Good"
                    : !activeValidation.sharpnessOk
                    ? "✕ Blurry Photo"
                    : "✕ Face Too Small"}
                </span>
              </>
              )
            ) : (
              cameraState === "ready" && (
                <span className="rounded-full bg-navy/75 px-3 py-1 text-[11px] font-medium text-white/95">
                  Align your face inside the oval guide
                </span>
              )
            )}
          </div>
        </div>

        {/* Camera capture controls bar */}
        <div className="mt-3.5 grid grid-cols-3 items-center gap-2 px-1">
          <div className="text-left">
            <p className="text-xs font-bold text-navy">
              {activePhoto ? "Retake or Replace" : "Capture Photo"}
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-0.5 text-[11px] font-semibold text-brand-blue hover:underline"
            >
              Upload from device
            </button>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              aria-label={
                activePhoto
                  ? `Retake ${POSE_META[activePose].shortLabel} photo`
                  : `Capture ${POSE_META[activePose].shortLabel} photo`
              }
              disabled={cameraState !== "ready" && !activePhoto}
              onClick={() => {
                if (activePhoto) {
                  onClearPosePhoto(activePose);
                } else {
                  handleCaptureFromCamera();
                }
              }}
              className={cx(
                "flex h-16 w-16 items-center justify-center rounded-full border-4 border-brand-blue/25 bg-brand-blue text-white shadow-md transition-transform active:scale-95",
                "disabled:cursor-not-allowed disabled:bg-blue-300 disabled:border-blue-100"
              )}
            >
              {activePhoto ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 12a9 9 0 1 0 3-6.7L3 8"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M3 3v5h5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <circle
                    cx="12"
                    cy="12"
                    r="8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M12 4l2.5 5.5M18.9 8l-5.5 2.5M20 12l-5.5 2.5M16 18.9l-2.5-5.5M12 20l-2.5-5.5M5.1 16l5.5-2.5M4 12l5.5-2.5M8 5.1l2.5 5.5"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </button>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSwitchCamera}
              disabled={!canSwitchCamera}
              title={
                canSwitchCamera
                  ? "Switch front/rear camera"
                  : "Camera switching is not supported on this device"
              }
              className={cx(
                "flex flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition-colors",
                canSwitchCamera
                  ? "text-navy hover:bg-surface"
                  : "cursor-not-allowed text-surface-muted opacity-60"
              )}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <path
                  d="M9.5 12.5a2.5 2.5 0 0 1 4.2-1.8M14.5 12.5a2.5 2.5 0 0 1-4.2 1.8"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
              <span>
                {facingMode === "user" ? "Use Rear Camera" : "Use Front Camera"}
              </span>
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelected}
          className="hidden"
          aria-label="Upload photo for active pose"
        />

        {uploadError && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-danger/30 bg-danger-light px-3.5 py-2.5 text-xs text-danger"
          >
            <p className="font-bold">Upload Rejected</p>
            <p className="mt-0.5">{uploadError}</p>
          </div>
        )}

        {activeValidation && !activeValidation.valid && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-danger/30 bg-danger-light px-3.5 py-2.5 text-xs text-danger"
          >
            <p className="font-bold">Photo Validation Failed</p>
            <p className="mt-0.5">{activeValidation.message}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => onClearPosePhoto(activePose)}
                className="rounded-lg bg-danger px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                Retake {POSE_META[activePose].shortLabel} Photo
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg border border-danger/40 bg-white px-2.5 py-1 text-[11px] font-semibold text-danger"
              >
                Replace File
              </button>
            </div>
          </div>
        )}
      </Card>
      </div>

      {/* Right Column: 3-Slot Pose Strip + Consistency + Submit CTA */}
      <div className="space-y-3.5 lg:col-span-5">
      {/* 3-slot pose thumbnail strip (strictly 3 poses: Front, Left, Right) */}
      <Card className="p-3.5 sm:p-4">
        <div className="grid grid-cols-3 gap-2.5">
          {REQUIRED_POSES.map((pose) => {
            const meta = POSE_META[pose];
            const item = photos[pose];
            const isActive = activePose === pose;
            const isValid = Boolean(item?.validation?.valid);
            const isFailed = Boolean(
              (item?.validation && !item.validation.valid) ||
                consistency?.mismatchedPoses.includes(pose)
            );

            return (
              <button
                key={pose}
                type="button"
                onClick={() => setActivePose(pose)}
                className="flex flex-col items-center text-center focus:outline-none"
              >
                <div
                  className={cx(
                    "relative aspect-square w-full overflow-hidden rounded-xl border-2 transition-all bg-surface",
                    isActive
                      ? "border-brand-blue ring-2 ring-brand-blue/20"
                      : isFailed
                      ? "border-danger"
                      : isValid
                      ? "border-success/60"
                      : "border-dashed border-surface-border"
                  )}
                >
                  <span className="absolute left-1.5 top-1.5 z-10 rounded bg-black/45 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {meta.number}
                  </span>

                  {item ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={`${meta.shortLabel} pose thumbnail`}
                        className="h-full w-full object-cover"
                      />
                      {item.isValidating ? (
                        <span className="absolute bottom-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-navy text-white">
                          <LoadingSpinner size={10} />
                        </span>
                      ) : isValid && !isFailed ? (
                        <span className="absolute bottom-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-success text-white shadow">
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
                        </span>
                      ) : isFailed ? (
                        <span className="absolute bottom-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-[11px] font-bold text-white shadow">
                          !
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-medium text-surface-muted">
                      Empty
                    </div>
                  )}
                </div>

                <span
                  className={cx(
                    "mt-1.5 text-xs font-semibold",
                    isActive
                      ? "text-brand-blue font-bold"
                      : isFailed
                      ? "text-danger"
                      : "text-navy"
                  )}
                >
                  {meta.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-3 border-t border-surface-border pt-2.5 text-center text-[11.5px] font-medium text-surface-muted">
          No glasses, masks, or filters &bull; Good front lighting
        </p>
      </Card>

      {/* Cross-photo consistency status */}
      {isCheckingConsistency && (
        <div className="flex items-center gap-2 rounded-2xl border border-brand-blue/25 bg-brand-blue-light px-4 py-3 text-xs font-semibold text-navy">
          <LoadingSpinner size={14} className="text-brand-blue" />
          Checking identity consistency across all 3 photos...
        </div>
      )}

      {!isCheckingConsistency && consistency && allThreeCapturedAndValid && (
        <div
          role={consistency.consistent ? "status" : "alert"}
          className={cx(
            "rounded-2xl border px-4 py-3 text-xs font-semibold",
            consistency.consistent
              ? "border-success/30 bg-success-light text-success"
              : "border-danger/30 bg-danger-light text-danger"
          )}
        >
          {consistency.message}
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger-light px-4 py-3 text-xs font-semibold text-danger"
        >
          {submitError}
        </div>
      )}

      <Button
        type="button"
        onClick={onSubmit}
        isLoading={isSubmitting}
        disabled={!isReadyToSubmit}
      >
        {submitLabel}
      </Button>
      </div>
    </div>
  );
}
