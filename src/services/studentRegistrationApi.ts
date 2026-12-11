import { apiClient, ApiError } from "./apiClient";
import {
  RegistrationServiceError,
  type RegistrationErrorCode,
  type RejectionDetailsResponse,
  type RegistrationStatusResponse,
  type RequestOtpRequest,
  type RequestOtpResponse,
  type ResubmitRegistrationRequest,
  type RosterLookupResponse,
  type SubmitRegistrationRequest,
  type ValidateConsistencyRequest,
  type ValidateConsistencyResponse,
  type ValidatePhotoRequest,
  type ValidatePhotoResponse,
  type VerifyOtpRequest,
  type VerifyOtpResponse,
} from "@/types/studentRegistration";

/**
 * Backend-agnostic contract for the student self-registration workflow.
 * UI components and contexts must depend only on this interface, never
 * directly on the mock adapter or raw HTTP endpoints.
 */
export interface StudentRegistrationService {
  readonly isMock: boolean;

  /** POST /api/register/request-otp/ */
  requestOtp(payload: RequestOtpRequest): Promise<RequestOtpResponse>;

  /** POST /api/register/verify-otp/ */
  verifyOtp(payload: VerifyOtpRequest): Promise<VerifyOtpResponse>;

  /** GET /api/register/roster/ */
  getRosterDetails(registrationToken: string): Promise<RosterLookupResponse>;

  /** POST /api/register/validate-photo/ */
  validatePhoto(payload: ValidatePhotoRequest): Promise<ValidatePhotoResponse>;

  /** POST /api/register/validate-consistency/ */
  validateConsistency(
    payload: ValidateConsistencyRequest
  ): Promise<ValidateConsistencyResponse>;

  /** POST /api/register/submit/ */
  submitRegistration(
    payload: SubmitRegistrationRequest
  ): Promise<RegistrationStatusResponse>;

  /** GET /api/register/status/ */
  getRegistrationStatus(
    registrationToken: string
  ): Promise<RegistrationStatusResponse>;

  /** GET /api/register/resubmit/<token>/ */
  getRejectionDetails(token: string): Promise<RejectionDetailsResponse>;

  /** POST /api/register/resubmit/<token>/ */
  resubmitRegistration(
    payload: ResubmitRegistrationRequest
  ): Promise<RegistrationStatusResponse>;

  /**
   * Optional development-only helper to transition the active mock registration
   * to REJECTED and return a working resubmission token for UI testing.
   */
  simulateTeamRejection?(
    registrationToken: string,
    reason?: string
  ): Promise<{ token: string }>;
}

function mapApiError(err: unknown): never {
  if (err instanceof RegistrationServiceError) {
    throw err;
  }
  if (err instanceof ApiError) {
    const status = err.status;
    const backendCode = (
      err.original as { response?: { data?: { code?: RegistrationErrorCode } } } | undefined
    )?.response?.data?.code;
    if (backendCode) {
      throw new RegistrationServiceError(err.message, backendCode, status);
    }
    if (status === 409) {
      throw new RegistrationServiceError(
        err.message || "You've already registered. Please log in.",
        "ALREADY_REGISTERED",
        status
      );
    }
    if (status === 429) {
      throw new RegistrationServiceError(err.message, "OTP_LOCKED", status);
    }
    if (status === 401 || status === 403) {
      throw new RegistrationServiceError(err.message, "INVALID_TOKEN", status);
    }
    if (status === 404) {
      throw new RegistrationServiceError(err.message, "NOT_IN_ROSTER", status);
    }
    if (status === 400 || status === 422) {
      throw new RegistrationServiceError(
        err.message,
        "VALIDATION_FAILED",
        status
      );
    }
    throw new RegistrationServiceError(err.message, "NETWORK_ERROR", status);
  }
  throw new RegistrationServiceError(
    err instanceof Error ? err.message : "Unexpected registration error.",
    "NETWORK_ERROR",
    null
  );
}

/**
 * Real HTTP client implementation targeting the future Django endpoints
 * described in IMPLEMENTATION_PLAN.md.
 *
 * Expected API contracts:
 * - POST /api/register/request-otp/        JSON: { email } -> { email, expiresInSeconds, expiresAt, message }
 * - POST /api/register/verify-otp/         JSON: { email, otp } -> { verified, email, registrationToken, expiresAt }
 * - GET  /api/register/roster/             Header: X-Registration-Token -> { student, approvedOptions }
 * - POST /api/register/validate-photo/     FormData: { pose, image } -> ValidatePhotoResponse
 * - POST /api/register/validate-consistency/ FormData: { front, left, right } -> ValidateConsistencyResponse
 * - POST /api/register/submit/             FormData: { details (JSON), front, left, right } -> RegistrationStatusResponse
 * - GET  /api/register/status/             Header: X-Registration-Token -> RegistrationStatusResponse
 * - GET  /api/register/resubmit/{token}/   -> RejectionDetailsResponse
 * - POST /api/register/resubmit/{token}/   FormData: { front, left, right } -> RegistrationStatusResponse
 */
export class RealStudentRegistrationApi implements StudentRegistrationService {
  readonly isMock = false;

  async requestOtp(payload: RequestOtpRequest): Promise<RequestOtpResponse> {
    try {
      const res = await apiClient.post<RequestOtpResponse>(
        "/api/register/request-otp/",
        payload
      );
      return res.data;
    } catch (err) {
      mapApiError(err);
    }
  }

  async verifyOtp(payload: VerifyOtpRequest): Promise<VerifyOtpResponse> {
    try {
      const res = await apiClient.post<VerifyOtpResponse>(
        "/api/register/verify-otp/",
        payload
      );
      return res.data;
    } catch (err) {
      mapApiError(err);
    }
  }

  async getRosterDetails(
    registrationToken: string
  ): Promise<RosterLookupResponse> {
    try {
      const res = await apiClient.get<RosterLookupResponse>(
        "/api/register/roster/",
        {
          headers: { "X-Registration-Token": registrationToken },
        }
      );
      return res.data;
    } catch (err) {
      mapApiError(err);
    }
  }

  async validatePhoto(
    payload: ValidatePhotoRequest
  ): Promise<ValidatePhotoResponse> {
    try {
      const formData = new FormData();
      formData.append("pose", payload.pose);
      formData.append("image", payload.file);
      const res = await apiClient.post<ValidatePhotoResponse>(
        "/api/register/validate-photo/",
        formData,
        {
          headers: { "X-Registration-Token": payload.registrationToken },
        }
      );
      return res.data;
    } catch (err) {
      mapApiError(err);
    }
  }

  async validateConsistency(
    payload: ValidateConsistencyRequest
  ): Promise<ValidateConsistencyResponse> {
    try {
      const formData = new FormData();
      formData.append("front", payload.photos.front);
      formData.append("left", payload.photos.left);
      formData.append("right", payload.photos.right);
      const res = await apiClient.post<ValidateConsistencyResponse>(
        "/api/register/validate-consistency/",
        formData,
        {
          headers: { "X-Registration-Token": payload.registrationToken },
        }
      );
      return res.data;
    } catch (err) {
      mapApiError(err);
    }
  }

  async submitRegistration(
    payload: SubmitRegistrationRequest
  ): Promise<RegistrationStatusResponse> {
    try {
      const formData = new FormData();
      formData.append("details", JSON.stringify(payload.details));
      formData.append("front", payload.photos.front);
      formData.append("left", payload.photos.left);
      formData.append("right", payload.photos.right);
      const res = await apiClient.post<RegistrationStatusResponse>(
        "/api/register/submit/",
        formData,
        {
          headers: { "X-Registration-Token": payload.registrationToken },
        }
      );
      return res.data;
    } catch (err) {
      mapApiError(err);
    }
  }

  async getRegistrationStatus(
    registrationToken: string
  ): Promise<RegistrationStatusResponse> {
    try {
      const res = await apiClient.get<RegistrationStatusResponse>(
        "/api/register/status/",
        {
          headers: { "X-Registration-Token": registrationToken },
        }
      );
      return res.data;
    } catch (err) {
      mapApiError(err);
    }
  }

  async getRejectionDetails(token: string): Promise<RejectionDetailsResponse> {
    try {
      const res = await apiClient.get<RejectionDetailsResponse>(
        `/api/register/resubmit/${encodeURIComponent(token)}/`
      );
      return res.data;
    } catch (err) {
      mapApiError(err);
    }
  }

  async resubmitRegistration(
    payload: ResubmitRegistrationRequest
  ): Promise<RegistrationStatusResponse> {
    try {
      const formData = new FormData();
      formData.append("front", payload.photos.front);
      formData.append("left", payload.photos.left);
      formData.append("right", payload.photos.right);
      const res = await apiClient.post<RegistrationStatusResponse>(
        `/api/register/resubmit/${encodeURIComponent(payload.token)}/`,
        formData
      );
      return res.data;
    } catch (err) {
      mapApiError(err);
    }
  }
}
