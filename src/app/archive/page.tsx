import Link from "next/link";
import { WorkstationFrame } from "@/components/WorkstationFrame";
import { HomeHotkey } from "@/components/HomeHotkey";

const SNAPSHOTS = [
  {
    id: "TAPE-92A",
    date: "1992-10-14",
    size: "14,336 B",
    note: "Initial bootloader image for Volume A (/dev/hda0).",
  },
  {
    id: "TAPE-92B",
    date: "1992-11-19",
    size: "8,192 B",
    note: "Amber phosphor lookup tables and tabular glyph ROM.",
  },
  {
    id: "TAPE-92C",
    date: "1992-11-30",
    size: "4,096 B",
    note: "Cylinder 404 bad-sector isolation manifest (read-only).",
  },
];

export default function ArchivePage() {
  return (
    <WorkstationFrame
      title="KESTREL OS v2.4 // DISK ARCHIVE"
      devicePath="/dev/hda0/archive"
      statusLabel="MOUNTED [200 OK]"
      statusTone="inode"
    >
      <HomeHotkey />
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#666258] pb-3">
          <div>
            <h1 className="font-display-pixel text-lg font-bold text-[#9dff7a] phosphor-inode sm:text-xl">
              /ARCHIVE — RECOVERED SYSTEM SNAPSHOTS
            </h1>
            <p className="mt-1 text-xs text-[#b7ae9c]">
              Verified cold-storage tape records mirrored to /dev/hda0/archive.
            </p>
          </div>
          <Link
            href="/"
            className="border border-[#9dff7a] bg-[#1a1a16] px-3 py-1.5 text-xs font-semibold text-[#9dff7a] transition-colors hover:bg-[#9dff7a] hover:text-[#1a1a16]"
          >
            [H] MOUNT ROOT DIRECTORY (/)
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {SNAPSHOTS.map((snap) => (
            <article key={snap.id} className="bezel-panel p-3 sm:p-4">
              <div className="flex items-center justify-between border-b border-[#666258] pb-2 text-xs">
                <span className="font-bold text-[#ffcf7b]">{snap.id}</span>
                <span className="text-[#9dff7a]">{snap.size}</span>
              </div>
              <p className="mt-2 text-[11px] text-[#b7ae9c]">
                STAMP: {snap.date}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#ffcf7b]">
                {snap.note}
              </p>
            </article>
          ))}
        </div>
      </div>
    </WorkstationFrame>
  );
}
