"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import {
  HindustanLogo,
  HindustanBadge40,
} from "@/components/layout/HindustanBrandmark";
import { ALLOWED_STUDENT_EMAIL_DOMAIN } from "@/types/studentRegistration";
import { cx } from "@/lib/utils";

const TOTAL_SLIDES = 4;

function PoseIllustration({ angle }: { angle: "front" | "left" | "right" }) {
  const shift = angle === "left" ? -5 : angle === "right" ? 5 : 0;
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="mx-auto text-navy"
    >
      <circle
        cx="24"
        cy="24"
        r="21"
        stroke="#E5E9F2"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <ellipse
        cx="24"
        cy="21"
        rx="9.5"
        ry="11.5"
        fill="#EFF4FF"
        stroke="#0B1E4D"
        strokeWidth="1.6"
      />
      <circle cx={20.5 + shift * 0.55} cy="19.5" r="1.2" fill="#0B1E4D" />
      <circle cx={27.5 + shift * 0.55} cy="19.5" r="1.2" fill="#0B1E4D" />
      <path
        d={`M${24 + shift * 0.65} 21v3.2`}
        stroke="#0B1E4D"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d={`M${21 + shift * 0.5} 26.5c1.5 1 4.5 1 6 0`}
        stroke="#0B1E4D"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M12.5 39c2.5-4 6.5-6 11.5-6s9 2 11.5 6"
        stroke="#0B1E4D"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {angle === "left" && (
        <path
          d="M10 24h5m-5 0 2.5-2.5M10 24l2.5 2.5"
          stroke="#2563EB"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {angle === "right" && (
        <path
          d="M38 24h-5m5 0-2.5-2.5M38 24l-2.5 2.5"
          stroke="#2563EB"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function RegistrationLandingSlideshow() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const touchStartX = useRef<number | null>(null);

  const isFirst = index === 0;
  const isLast = index === TOTAL_SLIDES - 1;

  function goToSlide(nextIndex: number) {
    if (nextIndex < 0 || nextIndex >= TOTAL_SLIDES || nextIndex === index) {
      return;
    }
    setDirection(nextIndex > index ? 1 : -1);
    setIndex(nextIndex);
  }

  function handleNext() {
    if (!isLast) goToSlide(index + 1);
  }

  function handlePrev() {
    if (!isFirst) goToSlide(index - 1);
  }

  function onTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (delta < -45 && !isLast) handleNext();
    else if (delta > 45 && !isFirst) handlePrev();
  }

  return (
    <div
      className="flex flex-1 flex-col justify-center bg-navy lg:bg-surface lg:px-6 lg:py-8"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="flex flex-1 flex-col bg-navy lg:mx-auto lg:w-full lg:max-w-5xl lg:flex-none lg:flex-row lg:overflow-hidden lg:rounded-[28px] lg:shadow-card-lg">
        {/* Brand Hero Column */}
        <div className="relative shrink-0 overflow-hidden lg:flex lg:w-[44%] lg:flex-col lg:justify-between lg:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 70% at 50% -10%, rgba(255,255,255,0.14), transparent 60%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full"
            style={{
              background:
                "radial-gradient(closest-side, rgba(59,130,246,0.32), rgba(59,130,246,0) 70%)",
            }}
          />
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-56 w-full max-w-md opacity-35"
            viewBox="0 0 400 200"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M120 0C260 20 340 90 400 60V0H120Z"
              fill="url(#reg-swoosh-gradient)"
            />
            <defs>
              <linearGradient
                id="reg-swoosh-gradient"
                x1="120"
                y1="0"
                x2="400"
                y2="60"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="white" stopOpacity="0.18" />
                <stop offset="1" stopColor="white" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>

          {/* Desktop Brand Lockup (always visible on lg+) */}
          <div className="relative hidden lg:flex lg:flex-col lg:h-full lg:justify-between">
            <div className="flex items-center justify-between gap-3">
              <HindustanLogo className="h-11" />
              <HindustanBadge40 className="h-12" />
            </div>

            <div className="my-8 flex flex-col items-center text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/hsfas-logo.png"
                alt="HSFAS official logo"
                className="h-28 w-auto object-contain"
              />
              <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white">
                HSFAS
              </h1>
              <div className="relative mt-2 h-1 w-28">
                <div
                  className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(56,189,248,0) 0%, rgba(56,189,248,0.85) 50%, rgba(56,189,248,0) 100%)",
                  }}
                />
                <div
                  className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-200"
                  style={{
                    boxShadow:
                      "0 0 4px 1px rgba(207,250,254,0.95), 0 0 8px 2px rgba(56,189,248,0.6)",
                  }}
                />
              </div>
              <p className="mt-2.5 text-sm text-white/75">
                HITS Smart Face Attendance System
              </p>
            </div>

            <p className="text-center text-xs font-medium text-white/60">
              Department of Computer Science &amp; Engineering
            </p>
          </div>

          {/* Mobile / Tablet Header (switches cleanly between full Welcome hero and compact header) */}
          <div className="relative lg:hidden">
            {isFirst ? (
              <>
                <div className="flex items-center justify-center gap-4 pt-5">
                  <HindustanLogo className="h-12" />
                  <HindustanBadge40 className="h-14" />
                </div>

                <div className="flex flex-col items-center px-6 pb-6 pt-3 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/assets/hsfas-logo.png"
                    alt="HSFAS official logo"
                    className="h-24 w-auto object-contain"
                  />
                  <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-white">
                    HSFAS
                  </h1>
                  <div className="relative mt-1.5 h-1 w-28">
                    <div
                      className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full"
                      style={{
                        background:
                          "linear-gradient(90deg, rgba(56,189,248,0) 0%, rgba(56,189,248,0.85) 50%, rgba(56,189,248,0) 100%)",
                      }}
                    />
                    <div
                      className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-200"
                      style={{
                        boxShadow:
                          "0 0 4px 1px rgba(207,250,254,0.95), 0 0 8px 2px rgba(56,189,248,0.6)",
                      }}
                    />
                  </div>
                  <p className="mt-2 text-sm text-white/75">
                    HITS Smart Face Attendance System
                  </p>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/assets/hsfas-logo.png"
                    alt="HSFAS logo"
                    className="h-9 w-auto object-contain"
                  />
                  <div>
                    <p className="text-sm font-extrabold tracking-tight text-white leading-none">
                      HSFAS
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-white/70">
                      CSE Student Portal
                    </p>
                  </div>
                </div>

                <HindustanLogo className="h-9" />
              </div>
            )}
          </div>
        </div>

        {/* Clean White Slideshow Content Panel */}
        <div className="flex flex-1 flex-col justify-between rounded-t-[32px] bg-white px-6 pb-6 pt-7 shadow-[0_-8px_30px_rgba(0,0,0,0.16)] lg:min-h-[540px] lg:w-[56%] lg:rounded-none lg:px-10 lg:py-9 lg:shadow-none">
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={index}
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -24 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {index === 0 && (
                <div className="text-center">
                  <p className="text-xs font-bold uppercase tracking-widest text-brand-blue">
                    Department of CSE
                  </p>
                  <h2 className="mt-2 text-[22px] font-extrabold leading-snug text-navy">
                    Student Face Registration
                  </h2>
                  <p className="mt-2.5 text-[14px] leading-relaxed text-surface-muted">
                    Welcome to the official onboarding portal. Enroll your face
                    profile once so classroom attendance recognizes you
                    automatically.
                  </p>

                  <div className="mt-7 grid grid-cols-3 divide-x divide-surface-border border-y border-surface-border py-4">
                    <div className="px-2">
                      <p className="text-base font-extrabold text-navy">01</p>
                      <p className="mt-0.5 text-[11.5px] font-semibold text-surface-muted">
                        College OTP
                      </p>
                    </div>
                    <div className="px-2">
                      <p className="text-base font-extrabold text-navy">02</p>
                      <p className="mt-0.5 text-[11.5px] font-semibold text-surface-muted">
                        Class Details
                      </p>
                    </div>
                    <div className="px-2">
                      <p className="text-base font-extrabold text-navy">03</p>
                      <p className="mt-0.5 text-[11.5px] font-semibold text-surface-muted">
                        3 Face Photos
                      </p>
                    </div>
                  </div>

                  <p className="mt-5 text-xs text-surface-muted">
                    Takes around 2 minutes. Please read the brief guide on the
                    next slides before starting.
                  </p>
                </div>
              )}

              {index === 1 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-brand-blue">
                    Guide 1 of 3 &bull; Verification
                  </p>
                  <h2 className="mt-1.5 text-[21px] font-extrabold leading-snug text-navy">
                    Before you begin
                  </h2>
                  <p className="mt-1 text-[13.5px] text-surface-muted">
                    Keep your university inbox accessible for a quick check.
                  </p>

                  <div className="mt-5 divide-y divide-surface-border border-t border-surface-border">
                    <div className="py-3.5">
                      <p className="text-sm font-bold text-navy">
                        Official university email
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-surface-muted">
                        Only addresses ending in{" "}
                        <span className="font-semibold text-navy">
                          {ALLOWED_STUDENT_EMAIL_DOMAIN}
                        </span>{" "}
                        are accepted.
                      </p>
                    </div>

                    <div className="py-3.5">
                      <p className="text-sm font-bold text-navy">
                        6-digit email OTP
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-surface-muted">
                        A verification code valid for 10 minutes is sent to your
                        college email to confirm ownership.
                      </p>
                    </div>

                    <div className="py-3.5">
                      <p className="text-sm font-bold text-navy">
                        Verify your class &amp; roll number
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-surface-muted">
                        Make sure your Roll Number, Year, and Section match your
                        CSE timetable so attendance is credited accurately.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {index === 2 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-brand-blue">
                    Guide 2 of 3 &bull; Photos
                  </p>
                  <h2 className="mt-1.5 text-[21px] font-extrabold leading-snug text-navy">
                    3 poses required
                  </h2>
                  <p className="mt-1 text-[13.5px] text-surface-muted">
                    Capture live with your camera or upload clear photos from
                    your device.
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-3 border-y border-surface-border py-4 text-center">
                    <div>
                      <PoseIllustration angle="front" />
                      <p className="mt-1.5 text-xs font-bold text-navy">
                        1. Front
                      </p>
                      <p className="text-[11px] text-surface-muted">
                        Look straight
                      </p>
                    </div>
                    <div>
                      <PoseIllustration angle="left" />
                      <p className="mt-1.5 text-xs font-bold text-navy">
                        2. Left
                      </p>
                      <p className="text-[11px] text-surface-muted">
                        Turn ~15&deg;
                      </p>
                    </div>
                    <div>
                      <PoseIllustration angle="right" />
                      <p className="mt-1.5 text-xs font-bold text-navy">
                        3. Right
                      </p>
                      <p className="text-[11px] text-surface-muted">
                        Turn ~15&deg;
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4 text-[12.5px]">
                    <div>
                      <p className="font-bold text-success">Recommended</p>
                      <ul className="mt-1.5 space-y-1.5 text-navy/85">
                        <li>&bull; Even front lighting</li>
                        <li>&bull; Plain background</li>
                        <li>&bull; Neutral face, clear focus</li>
                      </ul>
                    </div>
                    <div>
                      <p className="font-bold text-danger">Not allowed</p>
                      <ul className="mt-1.5 space-y-1.5 text-navy/85">
                        <li>&bull; Glasses, masks, or caps</li>
                        <li>&bull; Filters or heavy blur</li>
                        <li>&bull; Group or screen photos</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {index === 3 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-brand-blue">
                    Guide 3 of 3 &bull; Approval
                  </p>
                  <h2 className="mt-1.5 text-[21px] font-extrabold leading-snug text-navy">
                    What happens after you submit
                  </h2>
                  <p className="mt-1 text-[13.5px] text-surface-muted">
                    Every submission is checked before your attendance profile
                    goes live.
                  </p>

                  <ol className="mt-5 space-y-4">
                    <li className="flex items-start gap-3.5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-blue text-xs font-bold text-white">
                        1
                      </span>
                      <div>
                        <p className="text-sm font-bold text-navy">
                          Automatic quality validation
                        </p>
                        <p className="mt-0.5 text-[13px] text-surface-muted">
                          The portal verifies face clarity, framing, and
                          confirms all 3 angles belong to the same student.
                        </p>
                      </div>
                    </li>

                    <li className="flex items-start gap-3.5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                        2
                      </span>
                      <div>
                        <p className="text-sm font-bold text-navy">
                          Department team review
                        </p>
                        <p className="mt-0.5 text-[13px] text-surface-muted">
                          Our team verifies your photos. If a retake is needed,
                          you will get an email with a direct retake link.
                        </p>
                      </div>
                    </li>

                    <li className="flex items-start gap-3.5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success text-xs font-bold text-white">
                        3
                      </span>
                      <div>
                        <p className="text-sm font-bold text-navy">
                          Profile activated
                        </p>
                        <p className="mt-0.5 text-[13px] text-surface-muted">
                          Once approved, your face profile is processed and
                          enabled for all your CSE classes.
                        </p>
                      </div>
                    </li>
                  </ol>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Pagination Dots + Bottom Actions */}
        <div className="mt-6 space-y-4">
          <div
            className="flex items-center justify-center gap-2"
            role="tablist"
            aria-label="Portal guide slides"
          >
            {Array.from({ length: TOTAL_SLIDES }).map((_, slideIdx) => (
              <button
                key={slideIdx}
                type="button"
                role="tab"
                aria-selected={slideIdx === index}
                aria-label={`Slide ${slideIdx + 1}`}
                onClick={() => goToSlide(slideIdx)}
                className={cx(
                  "h-2 rounded-full transition-all",
                  slideIdx === index
                    ? "w-7 bg-brand-blue"
                    : "w-2 bg-surface-border hover:bg-surface-muted/60"
                )}
              />
            ))}
          </div>

          <div className="flex items-center gap-3">
            {!isFirst && (
              <Button
                type="button"
                variant="outline"
                onClick={handlePrev}
                className="w-1/3"
              >
                &larr; Back
              </Button>
            )}

            {!isLast ? (
              <Button
                type="button"
                onClick={handleNext}
                className={isFirst ? "w-full" : "flex-1"}
              >
                {isFirst ? "Get Started →" : "Next →"}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => router.push("/register/verify")}
                className="flex-1"
              >
                Start Registration &rarr;
              </Button>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
