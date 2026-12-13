import { ForgotPasswordForm } from "@/components/login/ForgotPasswordForm";
import { HindustanLogo, HindustanBadge40 } from "@/components/layout/HindustanBrandmark";
import { AppFooter } from "@/components/layout/AppFooter";
import Link from "next/link";

export default function ForgotPasswordPage() {
  return (
    <div className="relative flex min-h-screen flex-1 flex-col bg-navy">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 70% at 50% -10%, rgba(255,255,255,0.14), transparent 60%)",
        }}
      />

      <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-5 py-8 sm:px-8 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="mb-8 lg:col-span-5 lg:mb-0">
          <Link
            href="/login"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-white/75 transition-colors hover:text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M19 12H5M5 12L12 19M5 12L12 5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Back to login
          </Link>

          <div className="flex items-center gap-4">
            <HindustanLogo className="h-11 text-white" />
            <HindustanBadge40 className="h-12" />
          </div>

          <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Reset Password
          </h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/75">
            Enter your Faculty ID to receive a 6-digit verification code at your registered institutional email address.
          </p>
        </div>

        <div className="w-full max-w-md lg:col-span-7 lg:justify-self-end">
          <div className="rounded-3xl bg-white p-6 shadow-xl sm:p-8">
            <ForgotPasswordForm />
          </div>
        </div>
      </div>

      <AppFooter />
    </div>
  );
}
