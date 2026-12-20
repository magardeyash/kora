import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kora — Offline-First Learning",
  description:
    "Fast, offline-first courses with an AI tutor, active recall, and peer discussions — built to work smoothly on real networks everywhere.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
