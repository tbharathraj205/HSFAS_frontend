"use client";

import Link from "next/link";
import { HindustanLogo } from "@/components/layout/HindustanBrandmark";

export function StudentPortalHeader({
  title = "HSFAS Student Portal",
  subtitle,
  showPortalIcon = false,
}: {
  title?: string;
  subtitle: string;
  showPortalIcon?: boolean;
}) {
  return (
    <header className="sticky top-0 z-40 bg-navy px-4 py-3.5 text-white shadow-sm sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
        <Link
          href="/register"
          className={
            showPortalIcon
              ? "flex items-center gap-3 min-w-0"
              : "flex items-center gap-3 min-w-0 mx-auto lg:mx-0"
          }
        >
          {showPortalIcon && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/assets/hsfas-logo.png"
              alt="HSFAS official logo"
              className="h-10 w-auto shrink-0 object-contain"
            />
          )}
          <div className="min-w-0 text-left">
            <h1 className="text-[18px] font-extrabold tracking-tight text-white leading-tight sm:text-xl">
              {title}
            </h1>
            <p className="mt-0.5 text-xs font-medium text-white/75 truncate">
              {subtitle}
            </p>
          </div>
        </Link>

        <div className="hidden sm:block shrink-0">
          <HindustanLogo className="h-9" />
        </div>
      </div>
    </header>
  );
}
