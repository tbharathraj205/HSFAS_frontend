"use client";

import {
  ClipboardEvent,
  FormEvent,
  KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { StudentPortalHeader } from "./StudentPortalHeader";
import { RegistrationStepper } from "./RegistrationStepper";
import { studentRegistrationService } from "@/services/studentRegistrationService";
import { useStudentRegistration } from "@/context/StudentRegistrationContext";
import {
  ALLOWED_STUDENT_EMAIL_DOMAIN,
  OTP_LENGTH,
  RegistrationServiceError,
  type RequestOtpResponse,
} from "@/types/studentRegistration";
import { cx } from "@/lib/utils";

function isValidCollegeEmail(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  const atIndex = normalized.indexOf("@");
  return (
    atIndex > 0 &&
    normalized.endsWith(ALLOWED_STUDENT_EMAIL_DOMAIN) &&
    !normalized.includes(" ")
  );
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function EmailVerificationStep() {
  const router = useRouter();
  const { setVerifiedSession } = useStudentRegistration();

  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(
    Array.from({ length: OTP_LENGTH }, () => "")
  );
  const [otpMeta, setOtpMeta] = useState<RequestOtpResponse | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [alreadyRegisteredMsg, setAlreadyRegisteredMsg] = useState<
    string | null
  >(null);

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const emailLooksValid = useMemo(() => isValidCollegeEmail(email), [email]);
  const otpCode = otpDigits.join("");
  const isOtpExpired = otpMeta !== null && remainingSeconds <= 0;

  useEffect(() => {
    if (!otpMeta) return;

    const updateTimer = () => {
      const expiresAtMs = new Date(otpMeta.expiresAt).getTime();
      const diffSec = Math.max(
        0,
        Math.ceil((expiresAtMs - Date.now()) / 1000)
      );
      setRemainingSeconds(diffSec);
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(interval);
  }, [otpMeta]);

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setEmailError(null);
    setOtpError(null);
    setAlreadyRegisteredMsg(null);

    const normalized = email.trim().toLowerCase();
    if (!isValidCollegeEmail(normalized)) {
      setEmailError(
        `Only official ${ALLOWED_STUDENT_EMAIL_DOMAIN} email addresses are allowed.`
      );
      return;
    }

    setIsSending(true);
    try {
      const res = await studentRegistrationService.requestOtp({
        email: normalized,
      });
      setEmail(res.email);
      setOtpMeta(res);
      setOtpDigits(Array.from({ length: OTP_LENGTH }, () => ""));
      window.setTimeout(() => {
        otpRefs.current[0]?.focus();
      }, 50);
    } catch (err) {
      if (err instanceof RegistrationServiceError) {
        if (err.code === "ALREADY_REGISTERED") {
          setAlreadyRegisteredMsg(err.message);
        } else {
          setEmailError(err.message);
        }
      } else {
        setEmailError(
          err instanceof Error ? err.message : "Failed to send verification OTP."
        );
      }
    } finally {
      setIsSending(false);
    }
  }

  function handleDigitChange(index: number, rawValue: string) {
    setOtpError(null);
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    // Support multi-digit paste or autofill into a single cell
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, OTP_LENGTH).split("");
      setOtpDigits((prev) => {
        const next = [...prev];
        chars.forEach((ch, offset) => {
          if (index + offset < OTP_LENGTH) {
            next[index + offset] = ch;
          }
        });
        return next;
      });
      const focusTarget = Math.min(index + chars.length, OTP_LENGTH - 1);
      otpRefs.current[focusTarget]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });

    if (index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleDigitKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      e.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpPaste(e: ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    e.preventDefault();
    const chars = pasted.slice(0, OTP_LENGTH).split("");
    setOtpDigits(
      Array.from({ length: OTP_LENGTH }, (_, idx) => chars[idx] ?? "")
    );
    const focusIdx = Math.min(chars.length, OTP_LENGTH - 1);
    otpRefs.current[focusIdx]?.focus();
    setOtpError(null);
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setOtpError(null);

    if (!otpMeta) {
      setOtpError("Please send a verification OTP to your college email first.");
      return;
    }

    if (isOtpExpired) {
      setOtpError("Verification code has expired. Please request a new OTP.");
      return;
    }

    if (otpCode.length !== OTP_LENGTH) {
      setOtpError(`Please enter all ${OTP_LENGTH} digits of the OTP.`);
      return;
    }

    setIsVerifying(true);
    try {
      const result = await studentRegistrationService.verifyOtp({
        email: otpMeta.email,
        otp: otpCode,
      });
      setVerifiedSession(result.email, result.registrationToken);
      router.push("/register/details");
    } catch (err) {
      if (err instanceof RegistrationServiceError) {
        setOtpError(err.message);
      } else {
        setOtpError(
          err instanceof Error ? err.message : "Failed to verify OTP."
        );
      }
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <StudentPortalHeader
        subtitle="CSE Department Registration"
        showPortalIcon={true}
      />
      <RegistrationStepper currentStep={1} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 lg:py-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Desktop Context Panel */}
          <aside className="hidden lg:block lg:col-span-5">
            <Card className="p-6 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-brand-blue">
                Step 1 &bull; Email Verification
              </p>
              <h2 className="text-xl font-extrabold text-navy">
                Verify your student identity
              </h2>
              <p className="text-sm leading-relaxed text-surface-muted">
                We confirm your official university email before unlocking
                academic details and face photo capture.
              </p>

              <div className="divide-y divide-surface-border border-t border-surface-border text-xs">
                <div className="py-3">
                  <p className="font-bold text-navy">Allowed Domain</p>
                  <p className="mt-0.5 text-surface-muted">
                    {ALLOWED_STUDENT_EMAIL_DOMAIN}
                  </p>
                </div>
                <div className="py-3">
                  <p className="font-bold text-navy">OTP Validity</p>
                  <p className="mt-0.5 text-surface-muted">
                    6-digit code expires after 10 minutes (max 5 attempts).
                  </p>
                </div>
                <div className="py-3">
                  <p className="font-bold text-navy">One-Time Enrollment</p>
                  <p className="mt-0.5 text-surface-muted">
                    Already approved students cannot re-register using the same
                    email.
                  </p>
                </div>
              </div>
            </Card>
          </aside>

          <div className="lg:col-span-7">
            <Card className="p-5 sm:p-7">
          <h2 className="text-[20px] font-extrabold leading-snug text-navy">
            Verify Your Official College Email
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-surface-muted">
            Enter your university email to receive a 6-digit verification code.
          </p>

          <form onSubmit={handleSendOtp} className="mt-5 space-y-3.5">
            <Input
              id="college-email"
              type="email"
              label="College Email Address"
              placeholder={`23cu0310001${ALLOWED_STUDENT_EMAIL_DOMAIN}`}
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailError(null);
                setAlreadyRegisteredMsg(null);
              }}
              error={emailError ?? undefined}
              rightSlot={
                emailLooksValid ? (
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-success text-white"
                    title="Valid official college email domain"
                    aria-label="Valid official college email domain"
                  >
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
                ) : null
              }
            />

            {alreadyRegisteredMsg && (
              <div
                role="alert"
                className="rounded-xl border border-gold/40 bg-gold-light/40 px-3.5 py-3 text-sm font-semibold text-navy"
              >
                {alreadyRegisteredMsg}
              </div>
            )}

            <Button type="submit" isLoading={isSending}>
              {otpMeta ? "Resend Verification OTP" : "Send Verification OTP"}
            </Button>
          </form>

          {otpMeta?.isSimulated && (
            <div className="mt-4 rounded-xl border border-brand-blue/25 bg-brand-blue-light px-3.5 py-2.5 text-xs text-navy">
              <p className="font-bold text-brand-blue">
                Mock Adapter Active (Simulated OTP)
              </p>
              <p className="mt-0.5 text-navy/80">
                No real email was sent.{" "}
                {otpMeta.simulatedOtpHint && (
                  <>
                    Simulated 6-digit OTP:{" "}
                    <span className="font-mono font-bold text-navy">
                      {otpMeta.simulatedOtpHint}
                    </span>
                  </>
                )}
              </p>
            </div>
          )}

          <div className="my-5 border-t border-surface-border" />

          <form onSubmit={handleVerifyOtp} className="space-y-3.5">
            <div>
              <label
                htmlFor="otp-digit-0"
                className="block text-sm font-bold text-navy"
              >
                Enter 6-Digit OTP
              </label>

              <div className="mt-2.5 grid grid-cols-6 gap-2">
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    id={`otp-digit-${index}`}
                    ref={(el) => {
                      otpRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    maxLength={OTP_LENGTH}
                    aria-label={`OTP digit ${index + 1}`}
                    value={digit}
                    disabled={!otpMeta || isVerifying}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(index, e)}
                    onPaste={handleOtpPaste}
                    className={cx(
                      "h-12 w-full rounded-xl border bg-white text-center text-lg font-bold text-navy outline-none transition-all",
                      "disabled:bg-surface disabled:text-surface-muted",
                      otpError
                        ? "border-danger focus:ring-2 focus:ring-danger/20"
                        : "border-surface-border focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20"
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              {otpMeta ? (
                <span
                  className={cx(
                    "font-medium",
                    isOtpExpired ? "text-danger font-semibold" : "text-surface-muted"
                  )}
                >
                  {isOtpExpired
                    ? "Verification code expired. Please request a new OTP."
                    : `Code expires in ${formatCountdown(remainingSeconds)}`}
                </span>
              ) : (
                <span className="text-surface-muted">
                  Code expires in 10:00 after sending
                </span>
              )}
            </div>

            {otpError && (
              <p role="alert" className="text-sm font-medium text-danger">
                {otpError}
              </p>
            )}

            <Button
              type="submit"
              variant="secondary"
              isLoading={isVerifying}
              disabled={!otpMeta || isOtpExpired}
            >
              Verify &amp; Continue
            </Button>
          </form>
        </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
