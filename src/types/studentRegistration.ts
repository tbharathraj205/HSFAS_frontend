export const ALLOWED_STUDENT_EMAIL_DOMAIN = "@student.hindustanuniv.ac.in";
export const OTP_LENGTH = 6;
export const OTP_EXPIRY_SECONDS = 10 * 60; // 10 minutes

export const REQUIRED_POSES = ["front", "left", "right"] as const;
export type PoseType = (typeof REQUIRED_POSES)[number];

export type RegistrationStatus =
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "EMBEDDED"
  | "FAILED";

export type RegistrationErrorCode =
  | "INVALID_DOMAIN"
  | "ALREADY_REGISTERED"
  | "INVALID_OTP"
  | "OTP_EXPIRED"
  | "OTP_LOCKED"
  | "NOT_IN_ROSTER"
  | "INVALID_TOKEN"
  | "VALIDATION_FAILED"
  | "NETWORK_ERROR";

export class RegistrationServiceError extends Error {
  code: RegistrationErrorCode;
  status: number | null;

  constructor(
    message: string,
    code: RegistrationErrorCode,
    status: number | null = null
  ) {
    super(message);
    this.name = "RegistrationServiceError";
    this.code = code;
    this.status = status;
  }
}

export interface RequestOtpRequest {
  email: string;
}

export interface RequestOtpResponse {
  email: string;
  expiresInSeconds: number;
  expiresAt: string;
  message: string;
  /** True only when served by the local mock adapter (no real email sent). */
  isSimulated?: boolean;
  /** Development-only OTP hint exposed by the mock adapter for testing. */
  simulatedOtpHint?: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
}

export interface VerifyOtpResponse {
  verified: boolean;
  email: string;
  registrationToken: string;
  expiresAt: string;
  isSimulated?: boolean;
}

export interface RosterStudentDetails {
  rollNumber: string;
  fullName: string;
  department: string;
  year: string;
  section: string;
  email: string;
}

export interface ApprovedRosterOptions {
  /** Permitted name options tied strictly to the verified student identity. */
  fullNames: string[];
  departments: string[];
  years: string[];
  sections: string[];
  /** True when Master Roster CSV has not been imported yet. */
  allowCustomName?: boolean;
}

export interface RosterLookupResponse {
  student: RosterStudentDetails;
  approvedOptions: ApprovedRosterOptions;
  isSimulated?: boolean;
}

export type PhotoValidationIssueCode =
  | "NO_FACE"
  | "MULTIPLE_FACES"
  | "BLURRY"
  | "FACE_TOO_SMALL"
  | "DUPLICATE_FACE"
  | "INVALID_IMAGE";

export interface ValidatePhotoRequest {
  registrationToken: string;
  pose: PoseType;
  file: File;
}

export interface ValidatePhotoResponse {
  valid: boolean;
  pose: PoseType;
  faceCount: number;
  sharpnessOk: boolean;
  faceSizeOk: boolean;
  issues: PhotoValidationIssueCode[];
  message: string;
  isSimulated?: boolean;
}

export interface ValidateConsistencyRequest {
  registrationToken: string;
  photos: Record<PoseType, File>;
}

export interface ValidateConsistencyResponse {
  consistent: boolean;
  mismatchedPoses: PoseType[];
  message: string;
  isSimulated?: boolean;
}

export interface SubmitRegistrationRequest {
  registrationToken: string;
  details: RosterStudentDetails;
  photos: Record<PoseType, File>;
}

export interface SubmittedPhotoSummary {
  pose: PoseType;
  label: string;
  previewUrl: string;
  validated: boolean;
}

export type TimelineStepState = "completed" | "current" | "pending" | "rejected";

export interface VerificationTimelineItem {
  id: string;
  title: string;
  subtitle?: string;
  state: TimelineStepState;
}

export interface RegistrationStatusResponse {
  registrationId: string;
  status: RegistrationStatus;
  submittedAt: string;
  student: RosterStudentDetails;
  precheckSummary: {
    passed: boolean;
    message: string;
    validatedCount: number;
    totalCount: number;
  };
  photos: SubmittedPhotoSummary[];
  timeline: VerificationTimelineItem[];
  rejectionReason?: string | null;
  resubmitToken?: string | null;
  registrationToken?: string | null;
  isSimulated?: boolean;
}

export interface RejectionDetailsResponse {
  token: string;
  registrationId: string;
  student: RosterStudentDetails;
  rejectionReason: string;
  rejectedAt: string;
  requiredPoses: readonly PoseType[];
  isSimulated?: boolean;
}

export interface ResubmitRegistrationRequest {
  token: string;
  photos: Record<PoseType, File>;
}
