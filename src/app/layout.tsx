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
  title: "KESTREL-92 // Retro Workstation & Disk Salvage",
  description:
    "Kestrel-92 amber-phosphor workstation and read-only HTTP 404 disk salvage utility.",
};

export const viewport: Viewport = {
  themeColor: "#141310",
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
      <body className="min-h-screen bg-[#141310] text-[#ffcf7b] antialiased">
        {children}
      </body>
    </html>
  );
}
