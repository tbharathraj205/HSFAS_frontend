"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  ApprovedRosterOptions,
  PoseType,
  RegistrationStatusResponse,
  RosterStudentDetails,
  ValidateConsistencyResponse,
  ValidatePhotoResponse,
} from "@/types/studentRegistration";

const SESSION_STORAGE_KEY = "hsfas_student_reg_session_v1";

export interface CapturedPosePhoto {
  pose: PoseType;
  file: File;
  previewUrl: string;
  validation: ValidatePhotoResponse | null;
  isValidating: boolean;
}

interface PersistedSessionState {
  verifiedEmail: string | null;
  registrationToken: string | null;
  rosterDetails: RosterStudentDetails | null;
  approvedOptions: ApprovedRosterOptions | null;
  confirmedDetails: RosterStudentDetails | null;
  submissionStatus: RegistrationStatusResponse | null;
}

interface StudentRegistrationContextValue {
  isHydrated: boolean;
  verifiedEmail: string | null;
  registrationToken: string | null;
  rosterDetails: RosterStudentDetails | null;
  approvedOptions: ApprovedRosterOptions | null;
  confirmedDetails: RosterStudentDetails | null;
  photos: Partial<Record<PoseType, CapturedPosePhoto>>;
  consistency: ValidateConsistencyResponse | null;
  submissionStatus: RegistrationStatusResponse | null;

  setVerifiedSession: (email: string, registrationToken: string) => void;
  setRosterData: (
    student: RosterStudentDetails,
    options: ApprovedRosterOptions
  ) => void;
  updateConfirmedDetails: (details: RosterStudentDetails) => void;
  setPosePhoto: (pose: PoseType, photo: CapturedPosePhoto) => void;
  setPoseValidation: (
    pose: PoseType,
    validation: ValidatePhotoResponse | null,
    isValidating: boolean
  ) => void;
  clearPosePhoto: (pose: PoseType) => void;
  clearAllPhotos: () => void;
  setConsistency: (result: ValidateConsistencyResponse | null) => void;
  setSubmissionStatus: (status: RegistrationStatusResponse | null) => void;
  resetRegistration: () => void;
}

const StudentRegistrationContext =
  createContext<StudentRegistrationContextValue | null>(null);

const EMPTY_PERSISTED: PersistedSessionState = {
  verifiedEmail: null,
  registrationToken: null,
  rosterDetails: null,
  approvedOptions: null,
  confirmedDetails: null,
  submissionStatus: null,
};

export function StudentRegistrationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [persisted, setPersisted] =
    useState<PersistedSessionState>(EMPTY_PERSISTED);
  const [photos, setPhotos] = useState<
    Partial<Record<PoseType, CapturedPosePhoto>>
  >({});
  const [consistency, setConsistency] =
    useState<ValidateConsistencyResponse | null>(null);

  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        setPersisted(JSON.parse(raw) as PersistedSessionState);
      }
    } catch {
      // Ignore malformed session data
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const updatePersisted = useCallback(
    (updater: (prev: PersistedSessionState) => PersistedSessionState) => {
      setPersisted((prev) => {
        const next = updater(prev);
        try {
          window.sessionStorage.setItem(
            SESSION_STORAGE_KEY,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage quota issues
        }
        return next;
      });
    },
    []
  );

  const setVerifiedSession = useCallback(
    (email: string, registrationToken: string) => {
      updatePersisted(() => ({
        ...EMPTY_PERSISTED,
        verifiedEmail: email,
        registrationToken,
      }));
      setPhotos({});
      setConsistency(null);
    },
    [updatePersisted]
  );

  const setRosterData = useCallback(
    (student: RosterStudentDetails, options: ApprovedRosterOptions) => {
      updatePersisted((prev) => ({
        ...prev,
        rosterDetails: student,
        approvedOptions: options,
        confirmedDetails: prev.confirmedDetails ?? student,
      }));
    },
    [updatePersisted]
  );

  const updateConfirmedDetails = useCallback(
    (details: RosterStudentDetails) => {
      updatePersisted((prev) => ({
        ...prev,
        confirmedDetails: details,
      }));
    },
    [updatePersisted]
  );

  const setPosePhoto = useCallback(
    (pose: PoseType, photo: CapturedPosePhoto) => {
      if (photo.previewUrl.startsWith("blob:")) {
        previewUrlsRef.current.push(photo.previewUrl);
      }
      setPhotos((prev) => {
        const existing = prev[pose];
        if (existing && existing.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(existing.previewUrl);
        }
        return {
          ...prev,
          [pose]: photo,
        };
      });
      setConsistency(null);
    },
    []
  );

  const setPoseValidation = useCallback(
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
          [pose]: {
            ...current,
            validation,
            isValidating,
          },
        };
      });
    },
    []
  );

  const clearPosePhoto = useCallback((pose: PoseType) => {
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

  const clearAllPhotos = useCallback(() => {
    setPhotos((prev) => {
      Object.values(prev).forEach((item) => {
        if (item && item.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(item.previewUrl);
        }
      });
      return {};
    });
    setConsistency(null);
  }, []);

  const setSubmissionStatus = useCallback(
    (status: RegistrationStatusResponse | null) => {
      updatePersisted((prev) => ({
        ...prev,
        submissionStatus: status,
      }));
    },
    [updatePersisted]
  );

  const resetRegistration = useCallback(() => {
    clearAllPhotos();
    setPersisted(EMPTY_PERSISTED);
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, [clearAllPhotos]);

  const value = useMemo<StudentRegistrationContextValue>(
    () => ({
      isHydrated,
      verifiedEmail: persisted.verifiedEmail,
      registrationToken: persisted.registrationToken,
      rosterDetails: persisted.rosterDetails,
      approvedOptions: persisted.approvedOptions,
      confirmedDetails: persisted.confirmedDetails,
      photos,
      consistency,
      submissionStatus: persisted.submissionStatus,
      setVerifiedSession,
      setRosterData,
      updateConfirmedDetails,
      setPosePhoto,
      setPoseValidation,
      clearPosePhoto,
      clearAllPhotos,
      setConsistency,
      setSubmissionStatus,
      resetRegistration,
    }),
    [
      isHydrated,
      persisted,
      photos,
      consistency,
      setVerifiedSession,
      setRosterData,
      updateConfirmedDetails,
      setPosePhoto,
      setPoseValidation,
      clearPosePhoto,
      clearAllPhotos,
      setSubmissionStatus,
      resetRegistration,
    ]
  );

  return (
    <StudentRegistrationContext.Provider value={value}>
      {children}
    </StudentRegistrationContext.Provider>
  );
}

export function useStudentRegistration() {
  const ctx = useContext(StudentRegistrationContext);
  if (!ctx) {
    throw new Error(
      "useStudentRegistration must be used within StudentRegistrationProvider"
    );
  }
  return ctx;
}
