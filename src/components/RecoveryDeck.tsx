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
    size: "1,024 B",
    sector: "0x0012",
    flag: "OK",
    summary: "Mount fault trace & boot pass telemetry",
  },
  {
    id: "MANIFEST.SYS",
    size: "2,048 B",
    sector: "0x004A",
    flag: "SYS",
    summary: "Valid mounted directories on /dev/hda0",
  },
  {
    id: "QUARANTINE.0x194",
    size: "4,096 B",
    sector: "0x0194",
    flag: "BAD",
    summary: "Corrupted cylinder block — salvageable",
  },
  {
    id: "RECOVERY.TXT",
    size: "1,536 B",
    sector: "0x008C",
    flag: "OK",
    summary: "Operator instructions & keybindings",
  },
  {
    id: "ROOT_DIR/",
    size: "<DIR>",
    sector: "0x0001",
    flag: "DIR",
    summary: "Escape mount back to Root Volume (/)",
  },
];

const SECRET_ENTRY: DirectoryEntry = {
  id: "SYSOP_NOTE.ASC",
  size: "512 B",
  sector: "0x0F5C",
  flag: "SEC",
  summary: "Recovered hidden sysop record (FSCK)",
};

const CORRUPTED_HEX = [
  "0000: 4B 45 ?? ?? 52 45 4C 2D |KE??REL-|",
  "0008: 39 32 20 ?? 45 43 54 4F |92 ?ECTO|",
  "0010: 52 20 30 78 ?? 39 34 20 |R 0x?94 |",
  "0018: 46 41 55 4C ?? 20 43 52 |FAUL? CR|",
  "0020: 43 3A 20 42 41 44 ?? ?? |C: BAD??|",
  "0028: 00 FF 00 FF 19 92 ?? ?? |........|",
];

const REPAIRED_HEX = [
  "0000: 4B 45 53 54 52 45 4C 2D |KESTREL-|",
  "0008: 39 32 20 53 45 43 54 4F |92 SECTO|",
  "0010: 52 20 30 78 31 39 34 20 |R 0x194 |",
  "0018: 46 41 55 4C 54 20 43 52 |FAULT CR|",
  "0020: 43 3A 20 30 78 39 32 4B |C: 0x92K|",
  "0028: 53 41 4C 56 41 47 45 44 |SALVAGED|",
];

const SCHEMATIC_ART = [
  "  +--------------------------------------+",
  "  | KESTREL-92  [A:/dev/hda0]   CYL: 404 |",
  "  | +------------------+  [===]  [===]   |",
  "  | |  ______________  |  FDD-A  FDD-B   |",
  "  | | | > MOUNT OK   | |  ( )    ( )     |",
  "  | | | > SECTOR 194 | |  PWR [*]        |",
  "  | | |______________| |  SEEK[o]        |",
  "  | +------------------+                 |",
  "  +--------------------------------------+",
].join("\n");

const REPAIR_STAGES = [
  "PASS 1/4: LOCKING STEPPER HEAD ON CYLINDER 404...",
  "PASS 2/4: RECONSTRUCTING PARITY MAP [0x0194]...",
  "PASS 3/4: DECODING QUARANTINE PAYLOAD...",
  "PASS 4/4: CRC32 VERIFIED [0x92K404] — SALVAGE COMPLETE.",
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
  const [statusBanner, setStatusBanner] = useState<string>(
    "READ-ONLY RECOVERY MODE ACTIVE. USE ARROWS, TAB, OR SHORTCUTS."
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

  // Persist multi-visit telemetry in localStorage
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
        next ? "SYSTEM SPEAKER MUTED." : "SYSTEM SPEAKER ENABLED."
      );
      return next;
    });
  }, []);

  const startRepair = useCallback(() => {
    setSelectedId("QUARANTINE.0x194");

    if (repairState === "repaired") {
      kestrelAudio.playRepairComplete();
      setStatusBanner("SECTOR 0x194 ALREADY VERIFIED [CRC 0x92K404].");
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
      setStatusBanner("SECTOR 0x194 REPAIRED (STATIC MODE). SCHEMATIC RECOVERED.");
      return;
    }

    setRepairState("repairing");
    setRepairStep(0);
    kestrelAudio.playRepairStep();
    setStatusBanner("RECONSTRUCTING SECTOR 0x194 ON CYLINDER 404...");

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
        setStatusBanner(
          "SECTOR 0x194 REPAIRED. HARDWARE SCHEMATIC & ARCHIVE LOG RESTORED."
        );
      }
    }, 260);
  }, [repairState]);

  const runFsck = useCallback((viaCommand = false) => {
    setFsckUnlocked(true);
    setSelectedId("SYSOP_NOTE.ASC");
    kestrelAudio.playFsckUnlock();
    setStatusBanner(
      viaCommand
        ? "FSCK VERIFIED: HIDDEN FILE SYSOP_NOTE.ASC MOUNTED."
        : "FSCK COMPLETE: 5 INODES HEALTHY, SYSOP_NOTE.ASC UNLOCKED."
    );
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

  // Global keyboard shortcuts (guarded against inputs and modifier keys)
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
      ? "SEEK PASS #01 — COLD RECOVERY BOOT. INITIALIZING HEAD ALIGNMENT ON CYLINDER 404."
      : bootCount === 2
        ? "SEEK PASS #02 — REPEATED MOUNT FAULT DETECTED. CYLINDER 404 HEAD WEAR ELEVATED."
        : `WARNING: REPEATED SEEK FAILURES ON CYLINDER 404 — HIDDEN QUARANTINE SECTOR UNLOCKED [BOOT #${bootCount}]`;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-between px-3 py-4 sm:px-6 sm:py-6">
      <div className="bezel-frame w-full">
        {/* Top Firmware Bezel Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#666258] bg-[#1f1f1a] px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-xs font-bold tracking-wider text-[#ffcf7b] phosphor-amber sm:text-sm">
              KESTREL BIOS // DISK SALVAGE UTILITY v2.4
            </span>
            <span className="text-xs text-[#b7ae9c]">
              [VOLUME A: READ-ONLY]
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="border border-[#ffcf7b] px-2 py-0.5 text-xs font-semibold text-[#ffcf7b] phosphor-amber">
              ERROR 0x194 [HTTP 404]
            </span>
            <button
              type="button"
              onClick={toggleMute}
              aria-pressed={!isMuted}
              className="cursor-pointer border border-[#666258] bg-[#1a1a16] px-2.5 py-0.5 text-xs font-semibold text-[#ffcf7b] transition-colors hover:border-[#ffcf7b] hover:bg-[#26251e]"
            >
              [M] AUDIO: {isMuted ? "MUTED" : "ON"}
            </button>
          </div>
        </header>

        <main className="space-y-4 p-3 sm:p-5">
          {/* Plain-English Fault Diagnosis + Immediate Escape Route */}
          <section
            className="bezel-panel p-3 sm:p-4"
            aria-labelledby="fault-diagnosis-title"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#666258] pb-2">
              <h1
                id="fault-diagnosis-title"
                className="text-base font-bold tracking-wide text-[#ffcf7b] phosphor-amber sm:text-lg"
              >
                SECTOR 0x194 DID NOT RESOLVE — PAGE NOT FOUND (404)
              </h1>
              <span className="text-xs text-[#b7ae9c]">
                BOOT #{String(bootCount).padStart(2, "0")} {"//"} CHS 404/01/194
              </span>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[#ffcf7b]">
              The requested path{" "}
              <code className="border border-[#666258] bg-[#1a1a16] px-1.5 py-0.5 text-xs break-all text-[#9dff7a]">
                {pathname}
              </code>{" "}
              does not exist on this server. Kestrel OS mounted Volume A: in
              read-only recovery mode so you can inspect surviving files or
              return to a working directory.
              <span className="crt-cursor ml-1.5" aria-hidden="true" />
            </p>

            <p
              className={`mt-2 text-xs font-medium ${
                bootCount >= 3
                  ? "text-[#9dff7a] phosphor-inode"
                  : "text-[#b7ae9c]"
              }`}
            >
              {visitMessage}
            </p>

            {/* Escape Bar & Probable Mount Target */}
            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#666258] pt-3 md:grid-cols-12">
              <div className="flex flex-col justify-between border border-[#9dff7a] bg-[#1a1a16] p-3 md:col-span-6">
                <div>
                  <div className="text-[11px] font-bold tracking-wider text-[#9dff7a]">
                    GUARANTEED ESCAPE ROUTE
                  </div>
                  <p className="mt-1 text-xs text-[#b7ae9c]">
                    Return immediately to the healthy root filesystem (/dev/hda0).
                  </p>
                </div>
                <div className="mt-3">
                  <Link
                    href="/"
                    className="inline-flex w-full items-center justify-between border border-[#9dff7a] bg-[#9dff7a] px-3 py-2 text-xs font-bold text-[#1a1a16] transition-opacity hover:opacity-90 sm:w-auto sm:gap-3"
                  >
                    <span>[H] MOUNT ROOT DIRECTORY (/)</span>
                    <span aria-hidden="true">&rarr;</span>
                  </Link>
                </div>
              </div>

              <div className="flex flex-col justify-between border border-[#666258] bg-[#1a1a16] p-3 md:col-span-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold tracking-wider text-[#ffcf7b]">
                      PROBABLE MOUNT TARGET
                    </span>
                    <span className="text-[11px] text-[#9dff7a]">
                      MATCH: {mountGuess.confidence}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#b7ae9c]">
                    {mountGuess.reason}
                  </p>
                </div>
                <div className="mt-3">
                  <Link
                    href={mountGuess.route.path}
                    className="inline-flex w-full items-center justify-between border border-[#ffcf7b] bg-[#26251e] px-3 py-2 text-xs font-semibold text-[#ffcf7b] transition-colors hover:bg-[#ffcf7b] hover:text-[#1a1a16] sm:w-auto sm:gap-3"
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

          {/* Two-Pane Directory Tree + Hex & ASCII Sector Inspector */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Left/Top Pane: Surviving Directory Tree */}
            <section
              className="bezel-panel flex flex-col justify-between p-3 sm:p-4 md:col-span-5"
              aria-labelledby="surviving-files-heading"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#666258] pb-2">
                  <h2
                    id="surviving-files-heading"
                    className="text-xs font-bold tracking-widest text-[#ffcf7b]"
                  >
                    SURVIVING DIRECTORY (/dev/hda0)
                  </h2>
                  <span className="text-xs text-[#b7ae9c]">
                    {entries.length} ENTRIES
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
                            ? "border-[#9dff7a] bg-[#26251e]"
                            : "border-[#666258]/70 bg-[#1a1a16] hover:border-[#ffcf7b]"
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
                            <span className="text-[#b7ae9c]">{entry.size}</span>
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
                        <div className="mt-1 pl-3 text-[11px] text-[#b7ae9c]">
                          {entry.summary}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Controls Bar */}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#666258] pt-3">
                <button
                  type="button"
                  onClick={startRepair}
                  className="cursor-pointer border border-[#ffcf7b] bg-[#26251e] px-2.5 py-1.5 text-xs font-semibold text-[#ffcf7b] transition-colors hover:bg-[#ffcf7b] hover:text-[#1a1a16]"
                >
                  [R] REPAIR BAD SECTOR
                </button>
                <button
                  type="button"
                  onClick={() => runFsck(false)}
                  className="cursor-pointer border border-[#666258] bg-[#1a1a16] px-2.5 py-1.5 text-xs font-semibold text-[#ffcf7b] transition-colors hover:border-[#9dff7a] hover:text-[#9dff7a]"
                >
                  [F] RUN FSCK
                </button>
              </div>
            </section>

            {/* Right/Bottom Pane: Live Hex & ASCII Sector Inspector */}
            <section
              id="sector-inspector-panel"
              role="tabpanel"
              aria-labelledby={`tab-${activeEntry.id}`}
              className="bezel-panel flex flex-col justify-between p-3 sm:p-4 md:col-span-7"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#666258] pb-2">
                  <h2 className="text-xs font-bold tracking-widest text-[#ffcf7b]">
                    SECTOR INSPECTOR // {activeEntry.id}
                  </h2>
                  <span className="text-xs text-[#9dff7a]">
                    OFFSET {activeEntry.sector}
                  </span>
                </div>

                {/* File Metadata Strip */}
                <div className="mt-2.5 grid grid-cols-2 gap-2 border border-[#666258] bg-[#1a1a16] p-2 text-[11px] sm:grid-cols-4">
                  <div>
                    <span className="text-[#b7ae9c]">INODE: </span>
                    <span className="text-[#ffcf7b]">{activeEntry.sector}</span>
                  </div>
                  <div>
                    <span className="text-[#b7ae9c]">SIZE: </span>
                    <span className="text-[#ffcf7b]">{activeEntry.size}</span>
                  </div>
                  <div>
                    <span className="text-[#b7ae9c]">MODE: </span>
                    <span className="text-[#ffcf7b]">R/O</span>
                  </div>
                  <div>
                    <span className="text-[#b7ae9c]">CRC: </span>
                    <span
                      className={
                        activeEntry.id === "QUARANTINE.0x194" &&
                        repairState !== "repaired"
                          ? "text-[#ffcf7b]"
                          : "text-[#9dff7a]"
                      }
                    >
                      {activeEntry.id === "QUARANTINE.0x194" &&
                      repairState !== "repaired"
                        ? "MISMATCH"
                        : "VERIFIED"}
                    </span>
                  </div>
                </div>

                {/* Dynamic File Body */}
                <div className="mt-3 space-y-3 text-xs">
                  {activeEntry.id === "BOOT.LOG" && (
                    <>
                      <pre className="overflow-x-auto border border-[#666258] bg-[#1a1a16] p-3 leading-relaxed text-[#ffcf7b]">
{`0000: 4B 45 53 54 4F 53 32 34 |KESTOS24|
0008: 45 52 52 5F 30 78 31 39 |ERR_0x19|
0010: 34 20 48 54 54 50 5F 34 |4 HTTP_4|
0018: 30 34 20 52 45 41 44 4F |04 READO|`}
                      </pre>
                      <div className="border border-[#666258] bg-[#1a1a16] p-3 leading-relaxed text-[#b7ae9c]">
                        <p className="font-semibold text-[#ffcf7b]">
                          DECODED KERNEL BOOT LOG:
                        </p>
                        <p className="mt-1.5 break-all">
                          &gt; REQUESTED_PATH: &quot;{pathname}&quot;
                        </p>
                        <p>&gt; DOCUMENT_STATUS: HTTP 404 (UNMAPPED INODE)</p>
                        <p>&gt; RECOVERY_BOOT_COUNT: {bootCount}</p>
                        {previousFaultPath && (
                          <p className="break-all">
                            &gt; PRIOR_FAULT_PATH: &quot;{previousFaultPath}&quot;
                          </p>
                        )}
                        <p className="mt-2 text-[#9dff7a]">
                          &gt; SUGGESTED_MOUNT: {mountGuess.route.path} (
                          {mountGuess.route.label})
                        </p>
                      </div>
                    </>
                  )}

                  {activeEntry.id === "MANIFEST.SYS" && (
                    <div className="space-y-2 border border-[#666258] bg-[#1a1a16] p-3">
                      <p className="font-semibold text-[#ffcf7b]">
                        ACTIVE PARTITION TABLE (/dev/hda0):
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
                              <span className="text-[#b7ae9c]">
                                — {route.label}
                              </span>
                            </div>
                            <Link
                              href={route.path}
                              className="border border-[#9dff7a] px-2 py-0.5 text-[11px] font-semibold text-[#9dff7a] hover:bg-[#9dff7a] hover:text-[#1a1a16]"
                            >
                              MOUNT
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activeEntry.id === "QUARANTINE.0x194" && (
                    <div className="space-y-3">
                      <pre className="overflow-x-auto border border-[#666258] bg-[#1a1a16] p-3 leading-relaxed text-[#ffcf7b]">
                        {(repairState === "repaired"
                          ? REPAIRED_HEX
                          : CORRUPTED_HEX
                        ).join("\n")}
                      </pre>

                      {repairState === "corrupted" && (
                        <div className="border border-[#ffcf7b] bg-[#1a1a16] p-3">
                          <p className="font-bold text-[#ffcf7b]">
                            BAD SECTOR DETECTED AT CYLINDER 404 (0x0194)
                          </p>
                          <p className="mt-1 text-[#b7ae9c]">
                            Parity bits are misaligned. Run sector reconstruction
                            to salvage the archived workstation schematic and
                            engineering note.
                          </p>
                          <button
                            type="button"
                            onClick={startRepair}
                            className="mt-3 cursor-pointer border border-[#ffcf7b] bg-[#ffcf7b] px-3 py-1.5 text-xs font-bold text-[#1a1a16] transition-opacity hover:opacity-90"
                          >
                            [R] RECONSTRUCT SECTOR 0x194
                          </button>
                        </div>
                      )}

                      {repairState === "repairing" && (
                        <div
                          className="border border-[#ffcf7b] bg-[#1a1a16] p-3"
                          aria-live="polite"
                        >
                          <p className="font-bold text-[#ffcf7b]">
                            REPAIR IN PROGRESS...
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
                        <div className="space-y-3 border border-[#9dff7a] bg-[#1a1a16] p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-[#9dff7a] phosphor-inode">
                              SECTOR 0x194 SALVAGED [CRC 0x92K404]
                            </span>
                            <span className="text-[11px] text-[#9dff7a]">
                              PARITY 100%
                            </span>
                          </div>
                          <pre className="overflow-x-auto text-[11px] leading-snug text-[#9dff7a]">
                            {SCHEMATIC_ART}
                          </pre>
                          <p className="leading-relaxed text-[#ffcf7b]">
                            RECOVERED LOG (1992-11-30): &quot;Cylinder 404
                            reserved as the dead-link bulkhead. Every missing
                            URL lands here cleanly so the primary filesystem
                            never panics.&quot;
                          </p>
                          {bootCount >= 3 && (
                            <p className="border-t border-[#666258] pt-2 text-[#9dff7a]">
                              DEEP QUARANTINE NOTE (BOOT #{bootCount}): Repeated
                              seek passes verified. Volume A (/dev/hda0) remains
                              100% intact.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {activeEntry.id === "RECOVERY.TXT" && (
                    <div className="space-y-2 border border-[#666258] bg-[#1a1a16] p-3 leading-relaxed text-[#b7ae9c]">
                      <p className="font-bold text-[#ffcf7b]">
                        KESTREL-92 OPERATOR RECOVERY GUIDE
                      </p>
                      <p>
                        1. You reached a path that does not exist on Volume A:.
                        The server responded with HTTP 404.
                      </p>
                      <p>
                        2. Use <span className="text-[#ffcf7b]">ArrowUp</span> /{" "}
                        <span className="text-[#ffcf7b]">ArrowDown</span> or{" "}
                        <span className="text-[#ffcf7b]">Tab</span> to inspect
                        surviving files.
                      </p>
                      <p>
                        3. Press <span className="text-[#ffcf7b]">R</span> on{" "}
                        <span className="text-[#ffcf7b]">QUARANTINE.0x194</span>{" "}
                        to reconstruct the damaged sector.
                      </p>
                      <p>
                        4. Press <span className="text-[#ffcf7b]">F</span> or
                        type <span className="text-[#ffcf7b]">FSCK</span> to run
                        a full filesystem check.
                      </p>
                      <p>
                        5. Press <span className="text-[#9dff7a]">H</span> or
                        select{" "}
                        <span className="text-[#9dff7a]">ROOT_DIR/</span> to
                        return home safely.
                      </p>
                    </div>
                  )}

                  {activeEntry.id === "ROOT_DIR/" && (
                    <div className="space-y-3 border border-[#9dff7a] bg-[#1a1a16] p-3">
                      <p className="font-bold text-[#9dff7a] phosphor-inode">
                        READY TO MOUNT ROOT VOLUME (/)
                      </p>
                      <p className="text-[#b7ae9c]">
                        /dev/hda0 passed all superblock checks and is ready to
                        mount in read-write mode. This link works cleanly even in
                        a fresh tab with zero navigation history.
                      </p>
                      <Link
                        href="/"
                        className="inline-flex items-center gap-2 border border-[#9dff7a] bg-[#9dff7a] px-3 py-2 text-xs font-bold text-[#1a1a16] transition-opacity hover:opacity-90"
                      >
                        <span>MOUNT /dev/hda0 NOW (/)</span>
                        <span aria-hidden="true">&rarr;</span>
                      </Link>
                    </div>
                  )}

                  {activeEntry.id === "SYSOP_NOTE.ASC" && (
                    <div className="space-y-3 border border-[#9dff7a] bg-[#1a1a16] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#9dff7a] phosphor-inode">
                          FSCK SECRET RECORD // SYSOP_NOTE.ASC
                        </span>
                        <span className="text-[11px] text-[#9dff7a]">
                          INODE 0x0F5C
                        </span>
                      </div>
                      <pre className="overflow-x-auto border border-[#666258] bg-[#1f1f1a] p-2.5 text-[11px] text-[#ffcf7b]">
{`0000: 46 53 43 4B 5F 4F 4B 21 |FSCK_OK!|
0008: 4B 45 53 54 52 45 4C 39 |KESTREL9|
0010: 32 5F 53 59 53 4F 50 00 |2_SYSOP.|`}
                      </pre>
                      <p className="leading-relaxed text-[#ffcf7b]">
                        &quot;SYSOP MEMO (17:17 IST): You ran FSCK on an
                        emergency read-only disk. Most visitors panic and close
                        the tab—you checked the platters. Keep building things
                        that fail honestly.&quot;
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Live Status Strip */}
              <div
                className="mt-4 border-t border-[#666258] pt-3 text-xs text-[#9dff7a]"
                aria-live="polite"
              >
                &gt; {statusBanner}
              </div>
            </section>
          </div>
        </main>

        {/* Hardware Bezel Footer with Shortcut Legend */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#666258] bg-[#1f1f1a] px-3 py-2 text-xs text-[#b7ae9c] sm:px-4">
          <span>
            KEYS: [UP/DOWN] SELECT // [R] REPAIR // [F / FSCK] VERIFY // [M]
            AUDIO // [H] HOME
          </span>
          <Link
            href="/"
            className="font-semibold text-[#9dff7a] underline-offset-4 hover:underline"
          >
            EXIT TO ROOT (/)
          </Link>
        </footer>
      </div>
    </div>
  );
}
