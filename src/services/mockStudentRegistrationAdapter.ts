import {
  ALLOWED_STUDENT_EMAIL_DOMAIN,
  OTP_EXPIRY_SECONDS,
  REQUIRED_POSES,
  RegistrationServiceError,
  type ApprovedRosterOptions,
  type PhotoValidationIssueCode,
  type PoseType,
  type RejectionDetailsResponse,
  type RegistrationStatus,
  type RegistrationStatusResponse,
  type RequestOtpRequest,
  type RequestOtpResponse,
  type ResubmitRegistrationRequest,
  type RosterLookupResponse,
  type RosterStudentDetails,
  type SubmitRegistrationRequest,
  type SubmittedPhotoSummary,
  type ValidateConsistencyRequest,
  type ValidateConsistencyResponse,
  type ValidatePhotoRequest,
  type ValidatePhotoResponse,
  type VerificationTimelineItem,
  type VerifyOtpRequest,
  type VerifyOtpResponse,
} from "@/types/studentRegistration";
import type { StudentRegistrationService } from "./studentRegistrationApi";

const STORAGE_KEY = "hsfas_mock_student_registration_db_v1";

const POSE_LABELS: Record<PoseType, string> = {
  front: "Front",
  left: "Slight Left",
  right: "Slight Right",
};

const APPROVED_DEPARTMENTS = ["CSE"];
const APPROVED_YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const APPROVED_SECTIONS = [
  "Section A",
  "Section B",
  "Section C",
  "Section D",
];

interface SeedRosterEntry {
  student: RosterStudentDetails;
  permittedNames: string[];
  alreadyRegistered?: boolean;
}

const MASTER_CSE_ROSTER: Record<string, SeedRosterEntry> = {
  "23cu0310001@student.hindustanuniv.ac.in": {
    student: {
      rollNumber: "23CU0310001",
      fullName: "A S Avinash Lingam",
      department: "CSE",
      year: "3rd Year",
      section: "Section C",
      email: "23cu0310001@student.hindustanuniv.ac.in",
    },
    permittedNames: ["A S Avinash Lingam", "Avinash Lingam A S"],
  },
  "23cu0310002@student.hindustanuniv.ac.in": {
    student: {
      rollNumber: "23CU0310002",
      fullName: "V. Keerthana",
      department: "CSE",
      year: "3rd Year",
      section: "Section B",
      email: "23cu0310002@student.hindustanuniv.ac.in",
    },
    permittedNames: ["V. Keerthana", "Keerthana V"],
  },
  "23cu0310003@student.hindustanuniv.ac.in": {
    student: {
      rollNumber: "23CU0310003",
      fullName: "Suresh Thevar",
      department: "CSE",
      year: "4th Year",
      section: "Section C",
      email: "23cu0310003@student.hindustanuniv.ac.in",
    },
    permittedNames: ["Suresh Thevar", "Thevar Suresh"],
  },
  "23cu0310099@student.hindustanuniv.ac.in": {
    student: {
      rollNumber: "23CU0310099",
      fullName: "Vishwavel Sivakumar",
      department: "CSE",
      year: "4th Year",
      section: "Section A",
      email: "23cu0310099@student.hindustanuniv.ac.in",
    },
    permittedNames: ["Vishwavel Sivakumar"],
    alreadyRegistered: true,
  },
  "registered@student.hindustanuniv.ac.in": {
    student: {
      rollNumber: "23CU0310100",
      fullName: "Bharat Raj T",
      department: "CSE",
      year: "4th Year",
      section: "Section A",
      email: "registered@student.hindustanuniv.ac.in",
    },
    permittedNames: ["Bharat Raj T"],
    alreadyRegistered: true,
  },
};

interface MockOtpRecord {
  email: string;
  otp: string;
  expiresAtMs: number;
  attempts: number;
  used: boolean;
}

interface MockSessionRecord {
  token: string;
  email: string;
  expiresAtMs: number;
}

interface MockSubmissionRecord {
  registrationId: string;
  email: string;
  student: RosterStudentDetails;
  status: RegistrationStatus;
  submittedAt: string;
  photos: SubmittedPhotoSummary[];
  rejectionReason: string | null;
  rejectedAt: string | null;
  resubmitToken: string | null;
  resubmitTokenUsed: boolean;
}

interface MockDbState {
  otps: Record<string, MockOtpRecord>;
  sessions: Record<string, MockSessionRecord>;
  submissionsByEmail: Record<string, MockSubmissionRecord>;
  resubmitTokens: Record<string, string>; // token -> email
}

const DEMO_REJECT_EMAIL = "23cu0310055@student.hindustanuniv.ac.in";
const DEMO_REJECT_TOKEN = "demo-reject-token";

function createInitialDb(): MockDbState {
  return {
    otps: {},
    sessions: {},
    submissionsByEmail: {
      [DEMO_REJECT_EMAIL]: {
        registrationId: "REG-DEMO-1055",
        email: DEMO_REJECT_EMAIL,
        student: {
          rollNumber: "23CU0310055",
          fullName: "Priya Darshini R",
          department: "CSE",
          year: "3rd Year",
          section: "Section C",
          email: DEMO_REJECT_EMAIL,
        },
        status: "REJECTED",
        submittedAt: new Date(Date.now() - 3600_000).toISOString(),
        photos: [],
        rejectionReason:
          "Left profile photo was captured wearing glasses and lighting on the right profile was too dim. Please retake all three photos in bright front lighting without glasses.",
        rejectedAt: new Date(Date.now() - 1800_000).toISOString(),
        resubmitToken: DEMO_REJECT_TOKEN,
        resubmitTokenUsed: false,
      },
    },
    resubmitTokens: {
      [DEMO_REJECT_TOKEN]: DEMO_REJECT_EMAIL,
    },
  };
}

let memoryFallbackDb: MockDbState = createInitialDb();

function loadDb(): MockDbState {
  if (typeof window === "undefined") {
    return memoryFallbackDb;
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDb();
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as MockDbState;
  } catch {
    return memoryFallbackDb;
  }
}

function saveDb(db: MockDbState) {
  memoryFallbackDb = db;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in mock mode
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function delay(ms = 220): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function deriveRosterEntry(email: string): SeedRosterEntry {
  const existing = MASTER_CSE_ROSTER[email];
  if (existing) return existing;

  const localPart = email.split("@")[0] || "23cu0310999";
  const rollNumber = localPart.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16) || "23CU0310999";
  const displayName = localPart.includes(".")
    ? localPart
        .split(".")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ")
    : `Student ${rollNumber}`;

  return {
    student: {
      rollNumber,
      fullName: displayName,
      department: "CSE",
      year: "3rd Year",
      section: "Section C",
      email,
    },
    permittedNames: [displayName],
  };
}

function buildApprovedOptions(entry: SeedRosterEntry): ApprovedRosterOptions {
  const uniqueNames = Array.from(
    new Set([entry.student.fullName, ...entry.permittedNames])
  );
  return {
    fullNames: uniqueNames,
    departments: APPROVED_DEPARTMENTS,
    years: APPROVED_YEARS,
    sections: APPROVED_SECTIONS,
  };
}

function buildTimeline(status: RegistrationStatus): VerificationTimelineItem[] {
  if (status === "REJECTED") {
    return [
      {
        id: "email",
        title: "Email & Details Verified",
        state: "completed",
      },
      {
        id: "photos",
        title: "3 Photos Uploaded & Pre-Validated",
        state: "completed",
      },
      {
        id: "review",
        title: "Changes Requested by Review Team",
        subtitle: "Use the resubmission link to retake all three photos.",
        state: "rejected",
      },
      {
        id: "queue",
        title: "Face Profile Queued for Classroom Attendance",
        state: "pending",
      },
    ];
  }

  if (status === "APPROVED" || status === "EMBEDDED") {
    return [
      {
        id: "email",
        title: "Email & Details Verified",
        state: "completed",
      },
      {
        id: "photos",
        title: "3 Photos Uploaded & Pre-Validated",
        state: "completed",
      },
      {
        id: "review",
        title: "Team Review Approved",
        state: "completed",
      },
      {
        id: "queue",
        title:
          status === "EMBEDDED"
            ? "Face Profile Active for Classroom Attendance"
            : "Face Profile Queued for Classroom Attendance",
        state: status === "EMBEDDED" ? "completed" : "current",
      },
    ];
  }

  return [
    {
      id: "email",
      title: "Email & Details Verified",
      state: "completed",
    },
    {
      id: "photos",
      title: "3 Photos Uploaded & Pre-Validated",
      state: "completed",
    },
    {
      id: "review",
      title: "Team Review in Progress",
      subtitle: "You will be notified by email once reviewed.",
      state: "current",
    },
    {
      id: "queue",
      title: "Face Profile Queued for Classroom Attendance",
      state: "pending",
    },
  ];
}

function buildStatusResponse(
  record: MockSubmissionRecord
): RegistrationStatusResponse {
  return {
    registrationId: record.registrationId,
    status: record.status,
    submittedAt: record.submittedAt,
    student: record.student,
    precheckSummary: {
      passed: true,
      message:
        "Simulated pre-checks passed (3/3 photos validated in mock mode — awaiting backend AI & team verification)",
      validatedCount: record.photos.length,
      totalCount: REQUIRED_POSES.length,
    },
    photos: record.photos,
    timeline: buildTimeline(record.status),
    rejectionReason: record.rejectionReason,
    resubmitToken: record.resubmitToken,
    isSimulated: true,
  };
}

async function fileToDataUrl(file: File): Promise<string> {
  if (typeof FileReader === "undefined") {
    return "";
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

async function readImageDimensions(
  file: File
): Promise<{ width: number; height: number } | null> {
  if (typeof window === "undefined") return null;
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      const dims = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      return dims;
    } catch {
      return null;
    }
  }
  return null;
}

export class MockStudentRegistrationAdapter
  implements StudentRegistrationService
{
  readonly isMock = true;

  async requestOtp(payload: RequestOtpRequest): Promise<RequestOtpResponse> {
    await delay();
    const email = normalizeEmail(payload.email);

    if (!email.endsWith(ALLOWED_STUDENT_EMAIL_DOMAIN) || email.indexOf("@") <= 0) {
      throw new RegistrationServiceError(
        `Please enter a valid ${ALLOWED_STUDENT_EMAIL_DOMAIN} email address.`,
        "INVALID_DOMAIN",
        400
      );
    }

    const db = loadDb();
    const rosterEntry = MASTER_CSE_ROSTER[email];
    const existingSubmission = db.submissionsByEmail[email];

    if (
      rosterEntry?.alreadyRegistered ||
      (existingSubmission && existingSubmission.status !== "REJECTED")
    ) {
      throw new RegistrationServiceError(
        "You've already registered. Please log in.",
        "ALREADY_REGISTERED",
        409
      );
    }

    const isImmediateExpireTest =
      email === `expired${ALLOWED_STUDENT_EMAIL_DOMAIN}`;
    const otp = "123456";
    const expiresAtMs = isImmediateExpireTest
      ? Date.now() - 1000
      : Date.now() + OTP_EXPIRY_SECONDS * 1000;

    db.otps[email] = {
      email,
      otp,
      expiresAtMs,
      attempts: 0,
      used: false,
    };
    saveDb(db);

    return {
      email,
      expiresInSeconds: isImmediateExpireTest ? 0 : OTP_EXPIRY_SECONDS,
      expiresAt: new Date(expiresAtMs).toISOString(),
      message:
        "Mock mode: OTP generated locally (no email was actually sent).",
      isSimulated: true,
      simulatedOtpHint: otp,
    };
  }

  async verifyOtp(payload: VerifyOtpRequest): Promise<VerifyOtpResponse> {
    await delay();
    const email = normalizeEmail(payload.email);
    const otp = payload.otp.trim();

    const db = loadDb();
    const record = db.otps[email];

    if (!record) {
      throw new RegistrationServiceError(
        "Please request a verification code first.",
        "INVALID_OTP",
        400
      );
    }

    if (record.used) {
      throw new RegistrationServiceError(
        "This verification code has already been used. Request a new code.",
        "OTP_EXPIRED",
        400
      );
    }

    if (Date.now() > record.expiresAtMs) {
      throw new RegistrationServiceError(
        "Verification code has expired. Please request a new OTP.",
        "OTP_EXPIRED",
        400
      );
    }

    if (record.attempts >= 5) {
      throw new RegistrationServiceError(
        "Too many failed OTP attempts. Please request a new verification code.",
        "OTP_LOCKED",
        429
      );
    }

    if (otp !== record.otp) {
      record.attempts += 1;
      saveDb(db);
      const remaining = Math.max(0, 5 - record.attempts);
      throw new RegistrationServiceError(
        `Invalid 6-digit OTP. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
        "INVALID_OTP",
        400
      );
    }

    record.used = true;
    const token = generateId("mock-reg");
    const sessionExpiresAtMs = Date.now() + 30 * 60 * 1000;

    db.sessions[token] = {
      token,
      email,
      expiresAtMs: sessionExpiresAtMs,
    };
    saveDb(db);

    return {
      verified: true,
      email,
      registrationToken: token,
      expiresAt: new Date(sessionExpiresAtMs).toISOString(),
      isSimulated: true,
    };
  }

  async getRosterDetails(
    registrationToken: string
  ): Promise<RosterLookupResponse> {
    await delay();
    const db = loadDb();
    const session = db.sessions[registrationToken];
    if (!session || Date.now() > session.expiresAtMs) {
      throw new RegistrationServiceError(
        "Your verification session is missing or expired. Please verify your email again.",
        "INVALID_TOKEN",
        401
      );
    }

    const entry = deriveRosterEntry(session.email);
    return {
      student: { ...entry.student },
      approvedOptions: buildApprovedOptions(entry),
      isSimulated: true,
    };
  }

  async validatePhoto(
    payload: ValidatePhotoRequest
  ): Promise<ValidatePhotoResponse> {
    await delay(260);
    const { pose, file } = payload;
    const lowerName = file.name.toLowerCase();

    if (!file || file.size === 0) {
      return {
        valid: false,
        pose,
        faceCount: 0,
        sharpnessOk: false,
        faceSizeOk: false,
        issues: ["INVALID_IMAGE"],
        message: "Captured image is empty or unreadable. Please retake.",
        isSimulated: true,
      };
    }

    const issues: PhotoValidationIssueCode[] = [];
    let faceCount = 1;
    let sharpnessOk = true;
    let faceSizeOk = true;

    if (lowerName.includes("noface")) {
      faceCount = 0;
      issues.push("NO_FACE");
    } else if (lowerName.includes("multiface")) {
      faceCount = 2;
      issues.push("MULTIPLE_FACES");
    }

    if (lowerName.includes("blur")) {
      sharpnessOk = false;
      issues.push("BLURRY");
    }

    if (lowerName.includes("small")) {
      faceSizeOk = false;
      issues.push("FACE_TOO_SMALL");
    }

    const dims = await readImageDimensions(file);
    if (dims && (dims.width < 120 || dims.height < 120)) {
      faceSizeOk = false;
      if (!issues.includes("FACE_TOO_SMALL")) {
        issues.push("FACE_TOO_SMALL");
      }
    }

    if (issues.length > 0) {
      const reasons: string[] = [];
      if (issues.includes("NO_FACE")) reasons.push("No face detected");
      if (issues.includes("MULTIPLE_FACES"))
        reasons.push("Multiple faces detected — only 1 face is allowed");
      if (issues.includes("BLURRY"))
        reasons.push("Image appears blurry — hold the camera steady");
      if (issues.includes("FACE_TOO_SMALL"))
        reasons.push("Face is too small — move closer to the camera");

      return {
        valid: false,
        pose,
        faceCount,
        sharpnessOk,
        faceSizeOk,
        issues,
        message: `Mock pre-check failed: ${reasons.join("; ")}.`,
        isSimulated: true,
      };
    }

    return {
      valid: true,
      pose,
      faceCount: 1,
      sharpnessOk: true,
      faceSizeOk: true,
      issues: [],
      message:
        "Mock pre-check passed (simulated validation; real AI checks run on backend).",
      isSimulated: true,
    };
  }

  async validateConsistency(
    payload: ValidateConsistencyRequest
  ): Promise<ValidateConsistencyResponse> {
    await delay(250);
    const mismatchedPoses: PoseType[] = [];

    for (const pose of REQUIRED_POSES) {
      const file = payload.photos[pose];
      if (!file) {
        return {
          consistent: false,
          mismatchedPoses: [pose],
          message: `Missing ${POSE_LABELS[pose]} photo.`,
          isSimulated: true,
        };
      }
      if (file.name.toLowerCase().includes("mismatch")) {
        mismatchedPoses.push(pose);
      }
    }

    if (mismatchedPoses.length > 0) {
      return {
        consistent: false,
        mismatchedPoses,
        message:
          "Mock consistency check failed: photos appear to show different people. Retake the flagged photo(s).",
        isSimulated: true,
      };
    }

    return {
      consistent: true,
      mismatchedPoses: [],
      message:
        "Simulated consistency check passed across all 3 photos (mock mode — backend AI verification runs on server).",
      isSimulated: true,
    };
  }

  async submitRegistration(
    payload: SubmitRegistrationRequest
  ): Promise<RegistrationStatusResponse> {
    await delay(350);
    const db = loadDb();
    const session = db.sessions[payload.registrationToken];

    if (!session || Date.now() > session.expiresAtMs) {
      throw new RegistrationServiceError(
        "Your registration session expired. Please verify your email again.",
        "INVALID_TOKEN",
        401
      );
    }

    const entry = deriveRosterEntry(session.email);
    const options = buildApprovedOptions(entry);

    if (
      payload.details.rollNumber !== entry.student.rollNumber ||
      !options.fullNames.includes(payload.details.fullName) ||
      !options.departments.includes(payload.details.department) ||
      !options.years.includes(payload.details.year) ||
      !options.sections.includes(payload.details.section)
    ) {
      throw new RegistrationServiceError(
        "Submitted academic details do not match approved roster values.",
        "VALIDATION_FAILED",
        400
      );
    }

    const photos: SubmittedPhotoSummary[] = await Promise.all(
      REQUIRED_POSES.map(async (pose) => ({
        pose,
        label: POSE_LABELS[pose],
        previewUrl: await fileToDataUrl(payload.photos[pose]),
        validated: true,
      }))
    );

    const record: MockSubmissionRecord = {
      registrationId: generateId("REG"),
      email: session.email,
      student: {
        ...payload.details,
        rollNumber: entry.student.rollNumber,
        email: session.email,
      },
      status: "PENDING_REVIEW",
      submittedAt: new Date().toISOString(),
      photos,
      rejectionReason: null,
      rejectedAt: null,
      resubmitToken: null,
      resubmitTokenUsed: false,
    };

    db.submissionsByEmail[session.email] = record;
    saveDb(db);

    return buildStatusResponse(record);
  }

  async getRegistrationStatus(
    registrationToken: string
  ): Promise<RegistrationStatusResponse> {
    await delay();
    const db = loadDb();
    const session = db.sessions[registrationToken];
    if (!session) {
      throw new RegistrationServiceError(
        "No active registration session found.",
        "INVALID_TOKEN",
        401
      );
    }
    const record = db.submissionsByEmail[session.email];
    if (!record) {
      throw new RegistrationServiceError(
        "Registration has not been submitted yet.",
        "NOT_IN_ROSTER",
        404
      );
    }
    return buildStatusResponse(record);
  }

  async getRejectionDetails(token: string): Promise<RejectionDetailsResponse> {
    await delay();
    const db = loadDb();
    const email = db.resubmitTokens[token];
    const record = email ? db.submissionsByEmail[email] : undefined;

    if (!record || record.resubmitToken !== token || record.resubmitTokenUsed) {
      throw new RegistrationServiceError(
        "This resubmission link is invalid or has already been used.",
        "INVALID_TOKEN",
        404
      );
    }

    return {
      token,
      registrationId: record.registrationId,
      student: record.student,
      rejectionReason:
        record.rejectionReason ??
        "Photos did not meet verification requirements. Please retake all three poses.",
      rejectedAt: record.rejectedAt ?? new Date().toISOString(),
      requiredPoses: REQUIRED_POSES,
      isSimulated: true,
    };
  }

  async resubmitRegistration(
    payload: ResubmitRegistrationRequest
  ): Promise<RegistrationStatusResponse> {
    await delay(350);
    const db = loadDb();
    const email = db.resubmitTokens[payload.token];
    const record = email ? db.submissionsByEmail[email] : undefined;

    if (!record || record.resubmitToken !== payload.token || record.resubmitTokenUsed) {
      throw new RegistrationServiceError(
        "This resubmission link is invalid or has already been used.",
        "INVALID_TOKEN",
        404
      );
    }

    const photos: SubmittedPhotoSummary[] = await Promise.all(
      REQUIRED_POSES.map(async (pose) => ({
        pose,
        label: POSE_LABELS[pose],
        previewUrl: await fileToDataUrl(payload.photos[pose]),
        validated: true,
      }))
    );

    record.status = "PENDING_REVIEW";
    record.submittedAt = new Date().toISOString();
    record.photos = photos;
    record.rejectionReason = null;
    record.resubmitTokenUsed = true;

    // Ensure a session token exists so /register/status can inspect this record
    const sessionToken = generateId("mock-resub");
    db.sessions[sessionToken] = {
      token: sessionToken,
      email: record.email,
      expiresAtMs: Date.now() + 30 * 60 * 1000,
    };
    saveDb(db);

    return buildStatusResponse(record);
  }

  async simulateTeamRejection(
    registrationToken: string,
    reason = "Left profile photo was slightly blurred. Please retake all three photos in bright front lighting."
  ): Promise<{ token: string }> {
    await delay(150);
    const db = loadDb();
    const session = db.sessions[registrationToken];
    if (!session) {
      throw new RegistrationServiceError(
        "No active registration session to reject.",
        "INVALID_TOKEN",
        404
      );
    }
    const record = db.submissionsByEmail[session.email];
    if (!record) {
      throw new RegistrationServiceError(
        "No submission found for this session.",
        "NOT_IN_ROSTER",
        404
      );
    }

    const token = generateId("reject");
    record.status = "REJECTED";
    record.rejectionReason = reason;
    record.rejectedAt = new Date().toISOString();
    record.resubmitToken = token;
    record.resubmitTokenUsed = false;
    db.resubmitTokens[token] = record.email;
    saveDb(db);

    return { token };
  }
}
