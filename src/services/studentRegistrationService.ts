import { MockStudentRegistrationAdapter } from "./mockStudentRegistrationAdapter";
import {
  RealStudentRegistrationApi,
  type StudentRegistrationService,
} from "./studentRegistrationApi";

/**
 * Active student registration service.
 * Defaults to the mock adapter during frontend development until the
 * corresponding Django endpoints are deployed and
 * NEXT_PUBLIC_USE_MOCK_REGISTRATION="false" is configured.
 */
const useMock = process.env.NEXT_PUBLIC_USE_MOCK_REGISTRATION !== "false";

export const studentRegistrationService: StudentRegistrationService = useMock
  ? new MockStudentRegistrationAdapter()
  : new RealStudentRegistrationApi();
