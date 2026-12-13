"use client";

import { usePathname } from "next/navigation";
import { cx } from "@/lib/utils";

/**
 * Dynamically selects between:
 * - Full responsive multi-breakpoint layout for /register/*, /login, /forgot-password, and /admin/*
 * - Mobile-first 440px shell for faculty attendance pages
 */
export function ResponsiveAppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "";
  const isWidePortal =
    pathname === "/" ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/admin");

  if (isWidePortal) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-surface">
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full justify-center bg-[#e9edf5] sm:py-6">
      <div
        className={cx(
          "grid grid-rows-[1fr] min-h-screen w-full bg-surface",
          "sm:max-w-shell sm:min-h-[820px] sm:rounded-[28px] sm:overflow-hidden sm:shadow-card-lg"
        )}
      >
        {children}
      </div>
    </div>
  );
}
