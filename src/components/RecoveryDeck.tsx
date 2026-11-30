"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MOUNTED_ROUTES, guessProbableMountTarget } from "@/lib/route-matcher";
import { kestrelAudio } from "@/lib/sound-synth";
import {
  getBootTelemetryServerSnapshot,
  getBootTelemetrySnapshot,
  recordFaultBoot,
  subscribeBootTelemetry,
} from "@/lib/boot-telemetry";
import { RetroMonitorShell } from "@/components/RetroMonitorShell";
import { RoboAgent } from "@/components/RoboAgent";

type FileId =
  | "BOOT.LOG"
  | "MANIFEST.SYS"
  | "QUARANTINE.0x194"
  | "RECOVERY.TXT"
  | "ROOT_DIR/"
  | "SYSOP_NOTE.ASC";

interface DirectoryEntry {
  id: FileId;
  size: string;
  sector: string;
  flag: "OK" | "BAD" | "DIR" | "SYS" | "SEC";
  summary: string;
}

const BASE_ENTRIES: DirectoryEntry[] = [
  {
    id: "BOOT.LOG",
    size: "1 KB",
    sector: "0x0012",
    flag: "OK",
    summary: "What went wrong on this URL",
  },
  {
    id: "MANIFEST.SYS",
    size: "2 KB",
    sector: "0x004A",
    flag: "SYS",
    summary: "Working pages you can visit",
  },
  {
    id: "QUARANTINE.0x194",
    size: "4 KB",
    sector: "0x0194",
    flag: "BAD",
    summary: "Broken sector (Click or press R to fix)",
  },
  {
    id: "RECOVERY.TXT",
    size: "1 KB",
    sector: "0x008C",
    flag: "OK",
    summary: "Simple keyboard shortcuts & help",
  },
  {
    id: "ROOT_DIR/",
    size: "<DIR>",
    sector: "0x0001",
    flag: "DIR",
    summary: "Go back to Home Page (/)",
  },
];

const SECRET_ENTRY: DirectoryEntry = {
  id: "SYSOP_NOTE.ASC",
  size: "512 B",
  sector: "0x0F5C",
  flag: "SEC",
  summary: "Hidden Sysop memo (FSCK)",
};

const CORRUPTED_HEX = [
  "0000: 4B 45 ?? ?? 52 45 4C 2D |KE??REL-|",
  "0008: 39 32 20 ?? 45 43 54 4F |92 ?ECTO|",
  "0010: 52 20 30 78 ?? 39 34 20 |R 0x?94 |",
  "0018: 46 41 55 4C ?? 20 43 52 |FAUL? CR|",
  "0020: 43 3A 20 42 41 44 ?? ?? |C: BAD??|",
];

const REPAIRED_HEX = [
  "0000: 4B 45 53 54 52 45 4C 2D |KESTREL-|",
  "0008: 39 32 20 53 45 43 54 4F |92 SECTO|",
  "0010: 52 20 30 78 31 39 34 20 |R 0x194 |",
  "0018: 46 41 55 4C 54 20 43 52 |FAULT CR|",
  "0020: 43 3A 20 30 78 39 32 4B |C: 0x92K|",
];

// Compact 34-col schematic so it fits cleanly down to 360px mobile viewports
const SCHEMATIC_ART = [
  "+--------------------------------+",
  "| KESTREL-92  [/dev/hda0] CYL404 |",
  "| +------------+   [===]  [===]  |",
  "| | > MOUNT OK |   FDD-A  FDD-B  |",
  "| | > SEC 0194 |   PWR[*] SEEK[o]|",
  "| +------------+                 |",
  "+--------------------------------+",
].join("\n");

const REPAIR_STAGES = [
  "PASS 1/4: Locking drive head on Cylinder 404...",
  "PASS 2/4: Rebuilding parity bits [0x0194]...",
  "PASS 3/4: Decoding quarantined schematic...",
  "PASS 4/4: CRC32 Verified [0x92K404] — File repaired!",
];

export function RecoveryDeck() {
  const pathname = usePathname() || "/unknown";
  const router = useRouter();

  const [selectedId, setSelectedId] = useState<FileId>("BOOT.LOG");
  const { bootCount, previousFaultPath } = useSyncExternalStore(
    subscribeBootTelemetry,
    getBootTelemetrySnapshot,
    getBootTelemetryServerSnapshot
  );
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [repairState, setRepairState] = useState<
    "corrupted" | "repairing" | "repaired"
  >("corrupted");
  const [repairStep, setRepairStep] = useState<number>(0);
  const [fsckUnlocked, setFsckUnlocked] = useState<boolean>(false);
  const [roboEvent, setRoboEvent] = useState<string | undefined>(undefined);
  const [statusBanner, setStatusBanner] = useState<string>(
    "Recovery ready. Click any file or use the green Home button above."
  );

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const repairTimerRef = useRef<number | null>(null);
  const keyBufferRef = useRef<string>("");

  const mountGuess = useMemo(
    () => guessProbableMountTarget(pathname),
    [pathname]
  );

  const entries = useMemo(() => {
    return fsckUnlocked ? [...BASE_ENTRIES, SECRET_ENTRY] : BASE_ENTRIES;
  }, [fsckUnlocked]);

  const activeEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) ?? entries[0],
    [entries, selectedId]
  );

  useEffect(() => {
    recordFaultBoot(pathname);
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (repairTimerRef.current !== null) {
        window.clearInterval(repairTimerRef.current);
      }
    };
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      kestrelAudio.setMuted(next);
      setStatusBanner(
        next ? "Speaker muted." : "Speaker enabled — subtle drive ticks on."
      );
      return next;
    });
  }, []);

  const startRepair = useCallback(() => {
    setSelectedId("QUARANTINE.0x194");

    if (repairState === "repaired") {
      kestrelAudio.playRepairComplete();
      setStatusBanner("Sector 0x194 is already repaired [CRC 0x92K404].");
      return;
    }

    if (repairState === "repairing") {
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setRepairState("repaired");
      setRepairStep(REPAIR_STAGES.length - 1);
      kestrelAudio.playRepairComplete();
      setStatusBanner("Sector 0x194 repaired. Hardware schematic restored.");
      setRoboEvent("K-BIT: WOO! Look at that shiny schematic!");
      return;
    }

    setRepairState("repairing");
    setRepairStep(0);
    kestrelAudio.playRepairStep();
    setStatusBanner("Repairing broken sector 0x194...");
    setRoboEvent("K-BIT: Hold onto your floppy disks, rebuilding...");

    if (repairTimerRef.current !== null) {
      window.clearInterval(repairTimerRef.current);
    }

    let step = 0;
    repairTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step < REPAIR_STAGES.length - 1) {
        setRepairStep(step);
        kestrelAudio.playRepairStep();
      } else {
        if (repairTimerRef.current !== null) {
          window.clearInterval(repairTimerRef.current);
          repairTimerRef.current = null;
        }
        setRepairStep(REPAIR_STAGES.length - 1);
        setRepairState("repaired");
        kestrelAudio.playRepairComplete();
        setStatusBanner("Sector 0x194 repaired! Schematic & log restored.");
        setRoboEvent("K-BIT: WOO! Look at that shiny schematic!");
      }
    }, 240);
  }, [repairState]);

  const runFsck = useCallback((viaCommand = false) => {
    setFsckUnlocked(true);
    setSelectedId("SYSOP_NOTE.ASC");
    kestrelAudio.playFsckUnlock();
    setStatusBanner(
      viaCommand
        ? "FSCK complete: Secret file SYSOP_NOTE.ASC unlocked."
        : "Disk check complete: Secret file SYSOP_NOTE.ASC unlocked."
    );
    setRoboEvent("K-BIT: Ooh! You found the secret 1992 Sysop memo!");
  }, []);

  const selectEntry = useCallback(
    (id: FileId, triggerAction = false) => {
      if (id !== selectedId) {
        kestrelAudio.playSeekTick();
      }
      setSelectedId(id);

      if (triggerAction) {
        if (id === "ROOT_DIR/") {
          router.push("/");
          return;
        }
        if (id === "QUARANTINE.0x194") {
          startRepair();
        }
      }
    },
    [router, selectedId, startRepair]
  );

  // Global keyboard shortcuts (never hijack text inputs)
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const lower = event.key.toLowerCase();

      if (lower.length === 1 && /[a-z]/.test(lower)) {
        keyBufferRef.current = (keyBufferRef.current + lower).slice(-4);
        if (keyBufferRef.current === "fsck") {
          event.preventDefault();
          runFsck(true);
          return;
        }
      }

      if (lower === "h") {
        event.preventDefault();
        kestrelAudio.playSeekTick();
        router.push("/");
      } else if (lower === "r") {
        event.preventDefault();
        startRepair();
      } else if (lower === "f") {
        event.preventDefault();
        runFsck(false);
      } else if (lower === "m") {
        event.preventDefault();
        toggleMute();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, runFsck, startRepair, toggleMute]);

  function handleTabListKeyDown(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = entries[(index + 1) % entries.length];
      selectEntry(next.id, false);
      tabRefs.current[next.id]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = entries[(index - 1 + entries.length) % entries.length];
      selectEntry(prev.id, false);
      tabRefs.current[prev.id]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      const first = entries[0];
      selectEntry(first.id, false);
      tabRefs.current[first.id]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      const last = entries[entries.length - 1];
      selectEntry(last.id, false);
      tabRefs.current[last.id]?.focus();
    }
  }

  const visitMessage =
    bootCount === 1
      ? "First recovery boot on Cylinder 404."
      : bootCount === 2
        ? "Boot #2: Repeated missing-page fault detected on Cylinder 404."
        : `WARNING (Boot #${bootCount}): Repeated seek failures — deep quarantine log unlocked inside QUARANTINE.0x194.`;

  return (
    <RetroMonitorShell
      windowTitle={`kestrel@bios-salvage:~${pathname}`}
      mode="fault"
      headerTitle="KESTREL BIOS // DISK SALVAGE UTILITY v2.4"
      devicePath="READ-ONLY RECOVERY"
      statusLabel="ERROR 0x194 [HTTP 404]"
      rightSlot={
        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={!isMuted}
          className="cursor-pointer border border-[#666258] bg-[#1a1a16] px-2.5 py-0.5 text-xs font-semibold text-[#ffcf7b] transition-colors hover:border-[#ffcf7b] hover:bg-[#27251d]"
        >
          [M] AUDIO: {isMuted ? "MUTED" : "ON"}
        </button>
      }
      footerLeft={
        <span>
          KEYS: [UP/DOWN] BROWSE {"//"} [R] FIX FILE {"//"} [F / FSCK] SECRET{" "}
          {"//"} [H] HOME
        </span>
      }
      footerRight={
        <Link
          href="/"
          className="font-semibold text-[#9dff7a] underline-offset-4 hover:underline"
        >
          Go Back Home (/)
        </Link>
      }
    >
      <div className="space-y-4">
        {/* Clear Plain-English Diagnosis + Direct Escape */}
        <section
          className="bezel-panel p-3.5 sm:p-4"
          aria-labelledby="fault-diagnosis-title"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#666258]/70 pb-2">
            <h1
              id="fault-diagnosis-title"
              className="font-display-pixel crt-glitch-text text-lg font-bold tracking-wide text-[#ffcf7b] phosphor-amber sm:text-xl"
            >
              404 — PAGE NOT FOUND (SECTOR 0x194)
            </h1>
            <span className="text-xs text-[#c2b8a4]">
              BOOT #{String(bootCount).padStart(2, "0")}
            </span>
          </div>

          <p className="font-readable mt-2.5 text-sm leading-relaxed text-[#ffcf7b]">
            We couldn&apos;t find{" "}
            <code className="border border-[#666258] bg-[#141410] px-1.5 py-0.5 text-xs break-all text-[#9dff7a]">
              {pathname}
            </code>
            . That address does not exist on this server, so Kestrel OS booted
            into read-only recovery mode.
            <span className="crt-cursor ml-1.5" aria-hidden="true" />
          </p>

          <p
            className={`mt-1.5 text-xs ${
              bootCount >= 3
                ? "font-semibold text-[#9dff7a] phosphor-inode"
                : "text-[#c2b8a4]"
            }`}
          >
            {visitMessage}
          </p>

          {/* Obvious Action Buttons */}
          <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#666258]/70 pt-3 md:grid-cols-12">
            <div className="flex flex-col justify-between border border-[#9dff7a] bg-[#141410] p-3 md:col-span-6">
              <div>
                <div className="text-xs font-bold text-[#9dff7a]">
                  BACK TO SAFETY
                </div>
                <p className="mt-1 text-xs text-[#c2b8a4]">
                  Return to the healthy Kestrel-92 home page.
                </p>
              </div>
              <div className="mt-3">
                <Link
                  href="/"
                  className="inline-flex w-full items-center justify-between border border-[#9dff7a] bg-[#9dff7a] px-3 py-2 text-xs font-bold text-[#1a1a16] transition-opacity hover:opacity-90 sm:w-auto sm:gap-3"
                >
                  <span>[H] GO BACK HOME (/)</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between border border-[#666258] bg-[#141410] p-3 md:col-span-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#ffcf7b]">
                    DID YOU MEAN THIS PAGE?
                  </span>
                  <span className="text-[11px] text-[#9dff7a]">
                    {mountGuess.confidence}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#c2b8a4]">
                  {mountGuess.reason}
                </p>
              </div>
              <div className="mt-3">
                <Link
                  href={mountGuess.route.path}
                  className="inline-flex w-full items-center justify-between border border-[#ffcf7b] bg-[#27251d] px-3 py-2 text-xs font-semibold text-[#ffcf7b] transition-colors hover:bg-[#ffcf7b] hover:text-[#1a1a16] sm:w-auto sm:gap-3"
                >
                  <span>
                    OPEN {mountGuess.route.path} ({mountGuess.route.label})
                  </span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Disk Salvage Explorer */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Left/Top: Surviving Files */}
          <section
            className="bezel-panel flex flex-col justify-between p-3 sm:p-4 md:col-span-5"
            aria-labelledby="surviving-files-heading"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#666258]/70 pb-2">
                <h2
                  id="surviving-files-heading"
                  className="text-xs font-bold tracking-wider text-[#ffcf7b]"
                >
                  FILES ON THIS DISK
                </h2>
                <span className="text-xs text-[#c2b8a4]">
                  {entries.length} ITEMS
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Surviving disk files"
                aria-orientation="vertical"
                className="mt-3 space-y-1.5"
              >
                {entries.map((entry, idx) => {
                  const isSelected = entry.id === activeEntry.id;
                  const isHealthyBadge =
                    entry.flag === "DIR" ||
                    entry.flag === "SEC" ||
                    (entry.id === "QUARANTINE.0x194" &&
                      repairState === "repaired");

                  const flagText =
                    entry.id === "QUARANTINE.0x194" &&
                    repairState === "repaired"
                      ? "FIXED"
                      : entry.flag;

                  return (
                    <button
                      key={entry.id}
                      ref={(el) => {
                        tabRefs.current[entry.id] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`tab-${entry.id}`}
                      aria-selected={isSelected}
                      aria-controls="sector-inspector-panel"
                      onClick={() =>
                        selectEntry(
                          entry.id,
                          isSelected || entry.id === "ROOT_DIR/"
                        )
                      }
                      onKeyDown={(e) => handleTabListKeyDown(e, idx)}
                      className={`w-full cursor-pointer border px-2.5 py-2 text-left transition-colors ${
                        isSelected
                          ? "border-[#9dff7a] bg-[#27251d]"
                          : "border-[#666258]/70 bg-[#141410] hover:border-[#ffcf7b]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`font-bold ${
                            isSelected
                              ? "text-[#9dff7a] phosphor-inode"
                              : entry.id === "ROOT_DIR/"
                                ? "text-[#9dff7a]"
                                : "text-[#ffcf7b]"
                          }`}
                        >
                          {isSelected ? "> " : "  "}
                          {entry.id}
                        </span>
                        <span className="flex items-center gap-2 text-[11px]">
                          <span className="text-[#c2b8a4]">{entry.size}</span>
                          <span
                            className={`border px-1 ${
                              isHealthyBadge
                                ? "border-[#9dff7a] text-[#9dff7a]"
                                : "border-[#ffcf7b] text-[#ffcf7b]"
                            }`}
                          >
                            {flagText}
                          </span>
                        </span>
                      </div>
                      <div className="mt-1 pl-3 text-[11px] text-[#c2b8a4]">
                        {entry.summary}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Tools */}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-[#666258]/70 pt-3">
              <button
                type="button"
                onClick={startRepair}
                className="cursor-pointer border border-[#ffcf7b] bg-[#27251d] px-2.5 py-1.5 text-xs font-semibold text-[#ffcf7b] transition-colors hover:bg-[#ffcf7b] hover:text-[#1a1a16]"
              >
                [R] FIX BROKEN FILE
              </button>
              <button
                type="button"
                onClick={() => runFsck(false)}
                className="cursor-pointer border border-[#666258] bg-[#141410] px-2.5 py-1.5 text-xs font-semibold text-[#ffcf7b] transition-colors hover:border-[#9dff7a] hover:text-[#9dff7a]"
              >
                [F] DISK CHECK (FSCK)
              </button>
            </div>
          </section>

          {/* Right/Bottom: Plain-English + Hex File Viewer */}
          <section
            id="sector-inspector-panel"
            role="tabpanel"
            aria-labelledby={`tab-${activeEntry.id}`}
            className="bezel-panel flex flex-col justify-between p-3 sm:p-4 md:col-span-7"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#666258]/70 pb-2">
                <h2 className="text-xs font-bold tracking-wider text-[#ffcf7b]">
                  VIEWING // {activeEntry.id}
                </h2>
                <span className="text-xs text-[#9dff7a]">
                  SECTOR {activeEntry.sector}
                </span>
              </div>

              <div className="mt-3 space-y-3 text-xs">
                {activeEntry.id === "BOOT.LOG" && (
                  <>
                    <div className="border border-[#666258] bg-[#141410] p-3 leading-relaxed text-[#c2b8a4]">
                      <p className="font-semibold text-[#ffcf7b]">
                        PLAIN-ENGLISH SUMMARY:
                      </p>
                      <p className="mt-1.5 break-all">
                        &gt; Missing URL:{" "}
                        <span className="text-[#ffcf7b]">{pathname}</span>
                      </p>
                      <p>&gt; Server Response: HTTP 404 (Not Found)</p>
                      <p>&gt; Recovery Visits: {bootCount}</p>
                      {previousFaultPath && (
                        <p className="break-all">
                          &gt; Last Missing URL: {previousFaultPath}
                        </p>
                      )}
                      <p className="mt-2 text-[#9dff7a]">
                        &gt; Best Working Match: {mountGuess.route.path} (
                        {mountGuess.route.label})
                      </p>
                    </div>
                    <pre className="overflow-x-auto border border-[#666258] bg-[#141410] p-3 leading-relaxed text-[#ffcf7b]">
{`0000: 4B 45 53 54 4F 53 32 34 |KESTOS24|
0008: 45 52 52 5F 30 78 31 39 |ERR_0x19|
0010: 34 20 48 54 54 50 5F 34 |4 HTTP_4|
0018: 30 34 20 52 45 41 44 4F |04 READO|`}
                    </pre>
                  </>
                )}

                {activeEntry.id === "MANIFEST.SYS" && (
                  <div className="space-y-2 border border-[#666258] bg-[#141410] p-3">
                    <p className="font-semibold text-[#ffcf7b]">
                      WORKING PAGES YOU CAN OPEN RIGHT NOW:
                    </p>
                    <ul className="divide-y divide-[#666258]/60">
                      {MOUNTED_ROUTES.map((route) => (
                        <li
                          key={route.path}
                          className="flex flex-wrap items-center justify-between gap-2 py-2"
                        >
                          <div>
                            <span className="font-bold text-[#9dff7a]">
                              {route.path}
                            </span>{" "}
                            <span className="text-[#c2b8a4]">
                              — {route.label}
                            </span>
                          </div>
                          <Link
                            href={route.path}
                            className="border border-[#9dff7a] px-2.5 py-1 text-[11px] font-semibold text-[#9dff7a] hover:bg-[#9dff7a] hover:text-[#1a1a16]"
                          >
                            OPEN
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeEntry.id === "QUARANTINE.0x194" && (
                  <div className="space-y-3">
                    {repairState === "corrupted" && (
                      <div className="border border-[#ffcf7b] bg-[#141410] p-3">
                        <p className="font-bold text-[#ffcf7b]">
                          THIS FILE IS CORRUPTED — CAN BE REPAIRED!
                        </p>
                        <p className="mt-1 text-[#c2b8a4]">
                          Click the button below (or press R) to rebuild the
                          broken bytes and uncover what&apos;s hidden inside.
                        </p>
                        <button
                          type="button"
                          onClick={startRepair}
                          className="mt-3 cursor-pointer border border-[#ffcf7b] bg-[#ffcf7b] px-3 py-1.5 text-xs font-bold text-[#1a1a16] transition-opacity hover:opacity-90"
                        >
                          [R] REPAIR SECTOR 0x194 NOW
                        </button>
                      </div>
                    )}

                    {repairState === "repairing" && (
                      <div
                        className="border border-[#ffcf7b] bg-[#141410] p-3"
                        aria-live="polite"
                      >
                        <p className="font-bold text-[#ffcf7b]">
                          REPAIRING SECTOR...
                        </p>
                        <div className="mt-2 space-y-1 text-[#9dff7a]">
                          {REPAIR_STAGES.slice(0, repairStep + 1).map(
                            (stage) => (
                              <p key={stage}>&gt; {stage}</p>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {repairState === "repaired" && (
                      <div className="space-y-3 border border-[#9dff7a] bg-[#141410] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#9dff7a] phosphor-inode">
                            SECTOR REPAIRED [CRC 0x92K404]
                          </span>
                          <span className="text-[11px] text-[#9dff7a]">
                            100% HEALTHY
                          </span>
                        </div>
                        <pre className="overflow-x-auto text-[10px] leading-snug text-[#9dff7a] sm:text-xs">
                          {SCHEMATIC_ART}
                        </pre>
                        <p className="leading-relaxed text-[#ffcf7b]">
                          RECOVERED LOG (1992-11-30): &quot;Cylinder 404 is our
                          safe dead-link trap. Every broken URL lands here
                          cleanly so the main disk never crashes.&quot;
                        </p>
                        {bootCount >= 3 && (
                          <p className="border-t border-[#666258] pt-2 text-[#9dff7a]">
                            EXTRA QUARANTINE NOTE (BOOT #{bootCount}): You keep
                            visiting Cylinder 404—the hardware remembers!
                          </p>
                        )}
                      </div>
                    )}

                    <pre className="overflow-x-auto border border-[#666258] bg-[#141410] p-3 leading-relaxed text-[#ffcf7b]">
                      {(repairState === "repaired"
                        ? REPAIRED_HEX
                        : CORRUPTED_HEX
                      ).join("\n")}
                    </pre>
                  </div>
                )}

                {activeEntry.id === "RECOVERY.TXT" && (
                  <div className="space-y-2 border border-[#666258] bg-[#141410] p-3 leading-relaxed text-[#c2b8a4]">
                    <p className="font-bold text-[#ffcf7b]">
                      HOW TO USE THIS SCREEN
                    </p>
                    <p>
                      • <span className="text-[#9dff7a]">H</span> — Go straight
                      back to the Home Page (/).
                    </p>
                    <p>
                      • <span className="text-[#ffcf7b]">Arrow Keys / Tab</span>{" "}
                      — Browse files on the left.
                    </p>
                    <p>
                      • <span className="text-[#ffcf7b]">R</span> — Fix{" "}
                      <span className="text-[#ffcf7b]">QUARANTINE.0x194</span>{" "}
                      to uncover the hidden schematic.
                    </p>
                    <p>
                      • <span className="text-[#ffcf7b]">F</span> or type{" "}
                      <span className="text-[#ffcf7b]">FSCK</span> — Run disk
                      check to reveal a secret note.
                    </p>
                    <p>
                      • <span className="text-[#ffcf7b]">M</span> — Mute or
                      unmute retro computer beeps.
                    </p>
                  </div>
                )}

                {activeEntry.id === "ROOT_DIR/" && (
                  <div className="space-y-3 border border-[#9dff7a] bg-[#141410] p-3">
                    <p className="font-bold text-[#9dff7a] phosphor-inode">
                      READY TO RETURN HOME (/)
                    </p>
                    <p className="text-[#c2b8a4]">
                      Your main workstation desktop is healthy and ready. Works
                      even in a brand-new tab with zero browser history.
                    </p>
                    <Link
                      href="/"
                      className="inline-flex items-center gap-2 border border-[#9dff7a] bg-[#9dff7a] px-3 py-2 text-xs font-bold text-[#1a1a16] transition-opacity hover:opacity-90"
                    >
                      <span>GO TO HOME PAGE (/)</span>
                      <span aria-hidden="true">&rarr;</span>
                    </Link>
                  </div>
                )}

                {activeEntry.id === "SYSOP_NOTE.ASC" && (
                  <div className="space-y-3 border border-[#9dff7a] bg-[#141410] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#9dff7a] phosphor-inode">
                        SECRET FILE UNLOCKED // SYSOP_NOTE.ASC
                      </span>
                      <span className="text-[11px] text-[#9dff7a]">
                        INODE 0x0F5C
                      </span>
                    </div>
                    <p className="leading-relaxed text-[#ffcf7b]">
                      &quot;SYSOP MEMO (17:17 IST): You ran FSCK on an emergency
                      read-only disk. Most visitors panic and close the tab—you
                      checked the platters. Keep building things that fail
                      honestly.&quot;
                    </p>
                    <pre className="overflow-x-auto border border-[#666258] bg-[#1a1a16] p-2.5 text-[11px] text-[#ffcf7b]">
{`0000: 46 53 43 4B 5F 4F 4B 21 |FSCK_OK!|
0008: 4B 45 53 54 52 45 4C 39 |KESTREL9|
0010: 32 5F 53 59 53 4F 50 00 |2_SYSOP.|`}
                    </pre>
                  </div>
                )}
              </div>
            </div>

            <div
              className="mt-4 border-t border-[#666258]/70 pt-3 text-xs text-[#9dff7a]"
              aria-live="polite"
            >
              &gt; {statusBanner}
            </div>
          </section>
        </div>
      </div>

      <RoboAgent mode="fault" eventSignal={roboEvent} />
    </RetroMonitorShell>
  );
}
