import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { ResponsiveAppShell } from "@/components/layout/ResponsiveAppShell";

export const metadata: Metadata = {
  title: "HSFAS – HITS Smart Face Attendance System",
  description: "AI-powered classroom attendance via face recognition.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans" suppressHydrationWarning>
        <Providers>
          <ResponsiveAppShell>{children}</ResponsiveAppShell>
        </Providers>
      </body>
    </html>
  );
}
