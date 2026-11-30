import Link from "next/link";
import type { ReactNode } from "react";

interface WorkstationFrameProps {
  title: string;
  devicePath: string;
  statusLabel: string;
  statusTone?: "inode" | "amber";
  rightSlot?: ReactNode;
  children: ReactNode;
  footerNote?: string;
}

export function WorkstationFrame({
  title,
  devicePath,
  statusLabel,
  statusTone = "inode",
  rightSlot,
  children,
  footerNote = "KESTREL-92 WORKSTATION // BIOS REV 2.40 // READ-VERIFIED",
}: WorkstationFrameProps) {
  const statusClasses =
    statusTone === "inode"
      ? "border-[#9dff7a] text-[#9dff7a] phosphor-inode"
      : "border-[#ffcf7b] text-[#ffcf7b] phosphor-amber";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-between px-3 py-4 sm:px-6 sm:py-6">
      <div className="bezel-frame w-full">
        {/* Top Hardware Bezel Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#666258] bg-[#1f1f1a] px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-xs font-bold tracking-wider text-[#ffcf7b] phosphor-amber sm:text-sm">
              {title}
            </span>
            <span className="text-xs text-[#b7ae9c]">[{devicePath}]</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`border px-2 py-0.5 text-xs font-semibold tracking-wide ${statusClasses}`}
            >
              {statusLabel}
            </span>
            {rightSlot}
          </div>
        </header>

        {/* Primary Screen Body */}
        <main className="p-3 sm:p-5">{children}</main>

        {/* Hardware Bezel Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#666258] bg-[#1f1f1a] px-3 py-2 text-xs text-[#b7ae9c] sm:px-4">
          <span>{footerNote}</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="text-[#9dff7a] underline-offset-4 hover:underline"
            >
              /ROOT
            </Link>
            <Link
              href="/docs"
              className="text-[#ffcf7b] underline-offset-4 hover:underline"
            >
              /DOCS
            </Link>
            <Link
              href="/system"
              className="text-[#ffcf7b] underline-offset-4 hover:underline"
            >
              /SYSTEM
            </Link>
            <Link
              href="/archive"
              className="text-[#ffcf7b] underline-offset-4 hover:underline"
            >
              /ARCHIVE
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}

