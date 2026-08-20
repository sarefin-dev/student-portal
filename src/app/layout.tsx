import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArefinLab Student Portal",
  description: "Courses, live cohorts, and resources from ArefinLab.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
