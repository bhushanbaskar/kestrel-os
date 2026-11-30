import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KESTREL BIOS // DISK VOLUME A: (/dev/hda0)",
  description:
    "Kestrel-92 Workstation firmware and read-only sector salvage console.",
};

export const viewport: Viewport = {
  themeColor: "#1a1a16",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={ibmPlexMono.variable}>
      <body className="min-h-screen bg-[#1a1a16] text-[#ffcf7b] antialiased">
        <div className="crt-scanlines pointer-events-none fixed inset-0 z-50" aria-hidden="true" />
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}

