"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  HindustanLogo,
  HindustanBadge40,
} from "@/components/layout/HindustanBrandmark";
import { AppFooter } from "@/components/layout/AppFooter";
import { LoginForm } from "@/components/login/LoginForm";

const DEVELOPERS = [
  "Vishwavel Sivakumar",
  "V. Keerthana",
  "Suresh Thevar",
  "Bharat Raj T",
];

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, isHydrated, user } = useAuth();

  useEffect(() => {
    if (isHydrated && isAuthenticated) {
      if ((user as any)?.isAdmin === true) {
        router.replace("/admin/dashboard");
      } else {
        router.replace("/timetable");
      }
    }
  }, [isHydrated, isAuthenticated, user, router]);

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-navy lg:bg-surface">
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-12">
        {/* Left / Top Brand Hero */}
        <div className="relative flex shrink-0 flex-col justify-between overflow-hidden bg-navy lg:col-span-6 lg:px-10 lg:py-10 xl:col-span-5 xl:px-12">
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
              fill="url(#swoosh-gradient)"
            />
            <defs>
              <linearGradient
                id="swoosh-gradient"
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

          <div className="relative flex items-center justify-center gap-4 pt-4 lg:justify-start lg:pt-0">
            <HindustanLogo className="h-12 sm:h-14" />
            <HindustanBadge40 className="h-14 sm:h-16" />
          </div>

          <div className="relative flex flex-col items-center px-6 pb-4 pt-2 text-center lg:my-auto lg:items-start lg:px-0 lg:py-8 lg:text-left">
            {/*
              hsfas-logo.png is now icon-only (face + neural network + scan
              brackets) — it no longer contains the "HSFAS" wordmark, so the
              heading below is coded separately.
            */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/hsfas-logo.png"
              alt="HSFAS smart face recognition icon"
              className="h-24 w-auto object-contain sm:h-28 lg:h-32"
            />
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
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
                className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-200 lg:left-14"
                style={{
                  boxShadow:
                    "0 0 4px 1px rgba(207,250,254,0.95), 0 0 8px 2px rgba(56,189,248,0.6)",
                }}
              />
            </div>
            <p className="mt-2 text-sm text-white/75 sm:text-base">
              HITS Smart Face Attendance System
            </p>
            <p className="mt-2 hidden max-w-md text-sm leading-relaxed text-white/60 lg:block">
              Faculty and administrator portal for automated classroom attendance, timetable management, and student verification.
            </p>
          </div>

          {/* Desktop Credits Card */}
          <div className="relative hidden rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur-sm lg:block">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
                  Mentored by
                </p>
                <p className="mt-1 text-sm font-bold text-white">
                  Dr. J. Thangakumar
                </p>
                <p className="text-xs font-medium text-white/75">
                  Associate Dean (CS)
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
                  Developed by
                </p>
                <ul className="mt-1 space-y-0.5 text-xs font-semibold text-white/90">
                  {DEVELOPERS.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Right / Bottom Login Card */}
        <div className="flex flex-1 flex-col rounded-t-[32px] bg-white px-5 pb-6 pt-5 shadow-[0_-8px_30px_rgba(0,0,0,0.15)] sm:px-8 lg:col-span-6 lg:justify-center lg:rounded-none lg:bg-surface lg:px-12 lg:py-10 lg:shadow-none xl:col-span-7">
          <div className="mx-auto w-full max-w-md lg:rounded-3xl lg:border lg:border-surface-border lg:bg-white lg:p-8 lg:shadow-card-lg">
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-surface-muted transition-colors hover:text-navy"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to role selection
            </Link>
            <div className="text-center lg:text-left">
              <h2 className="text-xl font-bold text-navy sm:text-2xl">
                Welcome Back!
              </h2>
              <p className="mt-1 text-sm text-surface-muted">
                Sign in with your faculty or admin credentials
              </p>
            </div>

            <div className="mt-5">
              <LoginForm />
            </div>

            {/* Mobile/Tablet Credits Card */}
            <div className="mt-5 rounded-2xl bg-surface px-4 py-3 lg:hidden">
              <p className="text-xs font-medium text-surface-muted">
                Mentored by
              </p>
              <p className="mt-0.5 text-sm font-bold text-navy">
                Dr. J. Thangakumar
              </p>
              <p className="text-sm font-semibold text-navy/80">
                Associate Dean (CS)
              </p>

              <p className="mt-3 text-xs font-medium text-surface-muted">
                Developed by
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {DEVELOPERS.map((name) => (
                  <li key={name} className="text-sm font-semibold text-navy">
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <AppFooter />
    </div>
  );
}
