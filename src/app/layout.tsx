import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HR System - Human Resources",
  description:
    "Sistem HR untuk absensi, reimbursement, dan manajemen izin karyawan.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full" suppressHydrationWarning>
      <body className="h-full antialiased">{children}</body>
    </html>
  );
}
