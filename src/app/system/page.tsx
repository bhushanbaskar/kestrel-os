import Link from "next/link";
import { WorkstationFrame } from "@/components/WorkstationFrame";
import { HomeHotkey } from "@/components/HomeHotkey";

const TELEMETRY_ROWS = [
  ["CPU", "Kestrel-386DX @ 33 MHz"],
  ["MEMORY", "8192 KB SIMM (0 WAIT STATES)"],
  ["VIDEO", "HERCULES AMBER PHOSPHOR 720x348"],
  ["PRIMARY DISK", "/dev/hda0 — 42 MB MFM (CHS 615/4/17)"],
  ["FIRMWARE", "KESTREL BIOS v2.40 (ROM CHECKSUM 0xC404)"],
  ["QUARANTINE", "CYLINDER 404 / HEAD 01 / SECTOR 0x194"],
];

export default function SystemPage() {
  return (
    <WorkstationFrame
      title="KESTREL OS v2.4 // HARDWARE TELEMETRY"
      devicePath="/dev/hda0/system"
      statusLabel="MOUNTED [200 OK]"
      statusTone="inode"
    >
      <HomeHotkey />
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#666258] pb-3">
          <div>
            <h1 className="font-display-pixel text-lg font-bold text-[#9dff7a] phosphor-inode sm:text-xl">
              /SYSTEM — CMOS &amp; CONTROLLER STATUS
            </h1>
            <p className="mt-1 text-xs text-[#b7ae9c]">
              Live read-only snapshot of motherboard buses and disk geometry.
            </p>
          </div>
          <Link
            href="/"
            className="border border-[#9dff7a] bg-[#1a1a16] px-3 py-1.5 text-xs font-semibold text-[#9dff7a] transition-colors hover:bg-[#9dff7a] hover:text-[#1a1a16]"
          >
            [H] MOUNT ROOT DIRECTORY (/)
          </Link>
        </div>

        <section className="bezel-panel p-3 sm:p-4">
          <div className="divide-y divide-[#666258]/60">
            {TELEMETRY_ROWS.map(([key, value]) => (
              <div
                key={key}
                className="flex flex-col gap-1 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="font-semibold text-[#ffcf7b]">{key}</span>
                <span className="text-[#9dff7a]">{value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </WorkstationFrame>
  );
}
