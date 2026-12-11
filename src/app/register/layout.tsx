"use client";

import { StudentRegistrationProvider } from "@/context/StudentRegistrationContext";
import { AppFooter } from "@/components/layout/AppFooter";

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <StudentRegistrationProvider>
      <div className="flex flex-1 flex-col bg-surface min-h-screen">
        <div className="flex flex-1 flex-col">{children}</div>
        <AppFooter />
      </div>
    </StudentRegistrationProvider>
  );
}
