import Link from "next/link";
import type { ReactNode } from "react";
import { VHS } from "@/components/canvasui/VHS";

interface RetroMonitorShellProps {
  windowTitle: string;
  mode: "healthy" | "fault";
  headerTitle: string;
  devicePath: string;
  statusLabel: string;
  rightSlot?: ReactNode;
  children: ReactNode;
  footerLeft?: ReactNode;
  footerRight?: ReactNode;
}

export function RetroMonitorShell({
  windowTitle,
  mode,
  headerTitle,
  devicePath,
  statusLabel,
  rightSlot,
  children,
  footerLeft,
  footerRight,
}: RetroMonitorShellProps) {
  const isFault = mode === "fault";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-1.5 py-2 sm:px-5 sm:py-5">
      {/* Outer Retro Monitor Plastic Casing */}
      <div className="monitor-casing w-full rounded-xl p-1.5 sm:rounded-2xl sm:p-3.5">
        {/* Top Terminal Frame Bar (matches classic workstation bezel) */}
        <div className="flex items-center justify-between gap-2 px-2 pb-1.5 text-[11px] text-[#c2b8a4] sm:pb-2">
          <span className="truncate font-medium tracking-wide">
            {windowTitle}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                isFault ? "bg-[#ffcf7b]" : "bg-[#9dff7a]"
              }`}
              aria-hidden="true"
            />
            <span className="text-[10px] tracking-wider uppercase">
              {isFault ? "SYNC FAULT" : "PWR OK"}
            </span>
          </div>
        </div>

        {/* Inner Monitor Recess */}
        <div className="monitor-recess rounded-lg p-1 sm:rounded-xl sm:p-2">
          {/* Curved CRT Glass Screen */}
          <div
            className={`crt-glass rounded-lg sm:rounded-2xl ${
              isFault ? "crt-glass-fault" : ""
            }`}
          >
            {/* CRT Noise + Scanlines + Glitch Tear (pointer-events-none) */}
            <div
              className={`crt-noise-layer pointer-events-none absolute inset-0 z-30 ${
                isFault ? "crt-noise-fault" : ""
              }`}
              aria-hidden="true"
            />
            <div
              className={`pointer-events-none absolute inset-0 z-30 ${
                isFault ? "crt-scanlines-fault" : "crt-scanlines"
              }`}
              aria-hidden="true"
            />
            {isFault && (
              <div
                className="crt-glitch-bar pointer-events-none absolute inset-x-0 top-0 z-30"
                aria-hidden="true"
              />
            )}

            {/* Screen Content wrapped in WebGL VHS shader */}
            <VHS
              className="relative z-10 h-[78vh] min-h-[520px] w-full sm:h-[82vh]"
              wave={isFault ? 1 : 0.25}
              jitter={isFault ? 0.25 : 0.04}
              crease={isFault ? 0.14 : 0.02}
              switching={isFault ? 0.1 : 0.01}
              speed={isFault ? 0.55 : 0.35}
              aberration={isFault ? 2 : 1}
              bloom={isFault ? 0.4 : 0.2}
              grain={isFault ? 0.12 : 0.05}
              scanlines={isFault ? 0.14 : 0.08}
              saturation={1}
              barrel={0}
              vignette={isFault ? 0.15 : 0.08}
              switchingHeight={isFault ? 0.025 : 0.01}
              acBeat={isFault ? 1 : 0.3}
              exposure={1}
            >
              <div className="flex min-h-full flex-col justify-between">
                {/* Screen Top Status Strip */}
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#666258] bg-[#161612]/90 px-3 py-2.5 sm:px-5">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                    <span
                      className={`font-display-pixel text-sm font-bold tracking-wider phosphor-amber sm:text-base ${
                        isFault ? "crt-glitch-text" : ""
                      }`}
                    >
                      {headerTitle}
                    </span>
                    <span className="text-xs text-[#c2b8a4]">
                      [{devicePath}]
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`border px-2 py-0.5 text-xs font-semibold tracking-wide ${
                        isFault
                          ? "border-[#ffcf7b] text-[#ffcf7b] phosphor-amber"
                          : "border-[#9dff7a] text-[#9dff7a] phosphor-inode"
                      }`}
                    >
                      {statusLabel}
                    </span>
                    {rightSlot}
                  </div>
                </header>

                {/* Main Terminal Viewport */}
                <main className="flex-1 p-3 sm:p-5">{children}</main>

                {/* Screen Bottom Navigation Strip */}
                <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#666258] bg-[#161612]/90 px-3 py-2 text-xs text-[#c2b8a4] sm:px-5">
                  <div>{footerLeft}</div>
                  <nav
                    aria-label="Workstation routes"
                    className="flex flex-wrap items-center gap-3"
                  >
                    {footerRight ?? (
                      <>
                        <Link
                          href="/"
                          className="text-[#9dff7a] underline-offset-4 hover:underline"
                        >
                          Home (/)
                        </Link>
                        <Link
                          href="/docs"
                          className="text-[#ffcf7b] underline-offset-4 hover:underline"
                        >
                          Manual
                        </Link>
                        <Link
                          href="/system"
                          className="text-[#ffcf7b] underline-offset-4 hover:underline"
                        >
                          System
                        </Link>
                        <Link
                          href="/archive"
                          className="text-[#ffcf7b] underline-offset-4 hover:underline"
                        >
                          Archive
                        </Link>
                      </>
                    )}
                  </nav>
                </footer>
              </div>
            </VHS>
          </div>
        </div>

        {/* Monitor Bottom Hardware Chin */}
        <div className="flex items-center justify-between px-3 pt-1.5 text-[10px] tracking-widest text-[#948b7a] sm:pt-2">
          <span>KESTREL-92 // AMBER CRT-14</span>
          <span>50/60HZ</span>
        </div>
      </div>
    </div>
  );
}

