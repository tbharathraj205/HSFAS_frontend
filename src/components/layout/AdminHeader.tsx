"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { cx } from "@/lib/utils";
import { HindustanLogo, HindustanBadge40 } from "./HindustanBrandmark";

const ADMIN_NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/review", label: "Verify Registrations" },
  { href: "/admin/enroll-student", label: "Enroll Student" },
  { href: "/admin/assign-lecture", label: "Assign Lecture" },
] as const;

export function AdminHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname() || "";
  const router = useRouter();
  const { logout } = useAuth();

  function isActiveRoute(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-50 bg-navy text-white shadow-sm">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 pb-3 pt-3.5 sm:px-6 lg:px-8">
        <Link
          href="/admin/dashboard"
          className="flex shrink-0 items-center gap-3"
        >
          <HindustanLogo className="h-9 sm:h-10" />
          <HindustanBadge40 className="h-10 sm:h-11" />
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Admin navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {ADMIN_NAV_ITEMS.map((item) => {
            const active = isActiveRoute(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cx(
                  "rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap",
                  active
                    ? "bg-white text-navy shadow-sm"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <Link
            href="/profile"
            className="rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold text-white/90 transition-colors hover:bg-white/10"
          >
            Profile
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            className="rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-danger"
          >
            Logout
          </button>
        </div>

        {/* Mobile / Tablet Account Menu */}
        <div className="relative lg:hidden">
          <button
            type="button"
            aria-label="Admin menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/90 hover:bg-white/10"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="5.5" r="1.6" fill="currentColor" />
              <circle cx="12" cy="12" r="1.6" fill="currentColor" />
              <circle cx="12" cy="18.5" r="1.6" fill="currentColor" />
            </svg>
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                aria-hidden="true"
                tabIndex={-1}
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-40 cursor-default"
              />
              <div className="absolute right-0 top-11 z-50 w-52 overflow-hidden rounded-xl bg-white py-1 shadow-card-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    router.push("/profile");
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-semibold text-navy hover:bg-surface"
                >
                  Profile
                </button>
                <div className="my-1 h-px bg-surface-border" />
                {ADMIN_NAV_ITEMS.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      router.push(item.href);
                    }}
                    className={cx(
                      "flex w-full items-center px-3.5 py-2.5 text-left text-sm font-semibold hover:bg-surface",
                      isActiveRoute(item.href)
                        ? "bg-brand-blue-light text-brand-blue"
                        : "text-navy"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
                <div className="my-1 h-px bg-surface-border" />
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                    router.replace("/login");
                  }}
                  className="flex w-full items-center px-3.5 py-2.5 text-left text-sm font-semibold text-danger hover:bg-surface"
                >
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Page Title */}
      <div className="mx-auto w-full max-w-7xl px-4 pb-3 sm:px-6 lg:px-8">
        <h1 className="text-xl font-extrabold text-white sm:text-2xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-xs text-white/75 sm:text-sm">{subtitle}</p>
        )}
      </div>

      {/* Mobile / Tablet Quick-Switch Bar */}
      <nav
        aria-label="Admin sections"
        className="border-t border-white/10 bg-navy-dark/50 lg:hidden"
      >
        <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6">
          {ADMIN_NAV_ITEMS.map((item) => {
            const active = isActiveRoute(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cx(
                  "whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors",
                  active
                    ? "bg-white text-navy shadow-sm"
                    : "bg-white/10 text-white/85 hover:bg-white/20"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
