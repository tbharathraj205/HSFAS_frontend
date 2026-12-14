"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import {
  HindustanLogo,
  HindustanBadge40,
} from "@/components/layout/HindustanBrandmark";
import { AppFooter } from "@/components/layout/AppFooter";

export default function RootPage() {
  const router = useRouter();
  const { isAuthenticated, isHydrated, user } = useAuth();

  useEffect(() => {
    if (!isHydrated || !isAuthenticated) return;
    if ((user as any)?.isAdmin === true) {
      router.replace("/admin/dashboard");
    } else {
      router.replace("/timetable");
    }
  }, [isHydrated, isAuthenticated, user, router]);

  if (!isHydrated || isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-navy">
        <LoadingSpinner size={32} className="text-white" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-navy lg:bg-surface">
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-12">
        {/* Left / Top Brand Hero */}
        <div className="relative flex shrink-0 flex-col justify-between overflow-hidden bg-navy lg:col-span-5 lg:px-10 lg:py-10 xl:px-12">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 70% at 50% -10%, rgba(255,255,255,0.14), transparent 60%)",
            }}
          />
          <div
            className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full"
            style={{
              background:
                "radial-gradient(closest-side, rgba(59,130,246,0.35), rgba(59,130,246,0) 70%)",
            }}
          />
          <svg
            className="pointer-events-none absolute -right-10 -top-10 h-56 w-full max-w-md opacity-40"
            viewBox="0 0 400 200"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M120 0C260 20 340 90 400 60V0H120Z"
              fill="url(#landing-swoosh)"
            />
            <defs>
              <linearGradient
                id="landing-swoosh"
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

          <div className="relative flex items-center justify-center gap-4 pt-5 lg:justify-start lg:pt-0">
            <HindustanLogo className="h-12 sm:h-14" />
            <HindustanBadge40 className="h-14 sm:h-16" />
          </div>

          <div className="relative flex flex-col items-center px-6 pb-6 pt-3 text-center lg:my-auto lg:items-start lg:px-0 lg:py-10 lg:text-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/hsfas-logo.png"
              alt="HSFAS smart face recognition icon"
              className="h-24 w-auto object-contain sm:h-28 lg:h-32"
            />
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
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
                className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-200 lg:left-14"
                style={{
                  boxShadow:
                    "0 0 4px 1px rgba(207,250,254,0.95), 0 0 8px 2px rgba(56,189,248,0.6)",
                }}
              />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-white/90 sm:text-base">
              HITS Smart Face Attendance System
            </p>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-white/70 sm:text-sm">
              AI-powered classroom attendance and student facial registration portal for Hindustan Institute of Technology &amp; Science.
            </p>
          </div>

          <div className="relative hidden rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 backdrop-blur-sm lg:block">
            <p className="text-xs font-medium text-white/80">
              Department of Computer Science &amp; Engineering
            </p>
            <p className="mt-0.5 text-[11px] text-white/60">
              Fast classroom attendance &amp; verified student onboarding
            </p>
          </div>
        </div>

        {/* Right / Bottom Role Selection */}
        <div className="flex flex-1 flex-col rounded-t-[32px] bg-white px-5 pb-8 pt-6 shadow-[0_-8px_30px_rgba(0,0,0,0.15)] sm:px-8 lg:col-span-7 lg:justify-center lg:rounded-none lg:bg-surface lg:px-12 lg:py-12 lg:shadow-none">
          <div className="mx-auto w-full max-w-2xl">
            <div className="text-center lg:text-left">
              <span className="inline-block rounded-full bg-brand-blue-light px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-blue">
                Choose Your Portal
              </span>
              <h2 className="mt-3 text-2xl font-extrabold text-navy sm:text-3xl">
                Are you a Student or Faculty?
              </h2>
              <p className="mt-1.5 text-sm text-surface-muted sm:text-base">
                Select your role below to continue to the right workspace.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Student Card -> /register */}
              <Link
                href="/register"
                className="group flex flex-col justify-between rounded-2xl border border-surface-border bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-blue hover:shadow-card-lg sm:p-6"
              >
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-blue-light text-brand-blue transition-colors group-hover:bg-brand-blue group-hover:text-white">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                      <path d="M6 12v5c3 3 9 3 12 0v-5" />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-navy">Student</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-surface-muted">
                    Verify your college email, upload your 3 face registration photos, or check approval status.
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-brand-blue">
                  <span>Open Student Registration</span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-transform group-hover:translate-x-1"
                  >
                    <path d="M5 12h14M13 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>

              {/* Faculty / Admin Card -> /login */}
              <Link
                href="/login"
                className="group flex flex-col justify-between rounded-2xl border border-surface-border bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-navy hover:shadow-card-lg sm:p-6"
              >
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy/10 text-navy transition-colors group-hover:bg-navy group-hover:text-white">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-navy">
                    Faculty &amp; Admin
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-surface-muted">
                    Sign in to take classroom attendance, view timetables and reports, or verify student submissions.
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-1.5 text-sm font-bold text-navy">
                  <span>Sign In to Faculty Portal</span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-transform group-hover:translate-x-1"
                  >
                    <path d="M5 12h14M13 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <AppFooter />
    </div>
  );
}
