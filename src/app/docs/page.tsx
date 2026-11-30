import Link from "next/link";
import { WorkstationFrame } from "@/components/WorkstationFrame";
import { HomeHotkey } from "@/components/HomeHotkey";

export default function DocsPage() {
  return (
    <WorkstationFrame
      title="KESTREL OS v2.4 // OPERATOR MANUAL"
      devicePath="/dev/hda0/docs"
      statusLabel="MOUNTED [200 OK]"
      statusTone="inode"
    >
      <HomeHotkey />
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#666258] pb-3">
          <div>
            <h1 className="font-display-pixel text-lg font-bold text-[#9dff7a] phosphor-inode sm:text-xl">
              /DOCS — FIRMWARE RECOVERY HANDBOOK
            </h1>
            <p className="mt-1 text-xs text-[#b7ae9c]">
              Document ID: K92-MAN-04C // Revision 2.40 (1992-11-30)
            </p>
          </div>
          <Link
            href="/"
            className="border border-[#9dff7a] bg-[#1a1a16] px-3 py-1.5 text-xs font-semibold text-[#9dff7a] transition-colors hover:bg-[#9dff7a] hover:text-[#1a1a16]"
          >
            [H] MOUNT ROOT DIRECTORY (/)
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <section className="bezel-panel p-3 sm:p-4">
            <h2 className="border-b border-[#666258] pb-1.5 text-xs font-bold tracking-wider text-[#ffcf7b]">
              01. ERROR 0x194 (HTTP 404) RECOVERY
            </h2>
            <p className="mt-2.5 text-xs leading-relaxed text-[#b7ae9c]">
              When the Kestrel host fails to resolve a requested directory
              inode, the BIOS automatically drops into read-only Disk Salvage
              mode and emits an authoritative{" "}
              <span className="text-[#ffcf7b]">HTTP 404</span> header.
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-[#ffcf7b]">
              <li>&gt; ArrowUp / ArrowDown : Select surviving file</li>
              <li>&gt; Enter / Space : Inspect or repair sector</li>
              <li>&gt; R : Reconstruct QUARANTINE.0x194</li>
              <li>&gt; F or FSCK : Run filesystem check</li>
              <li>&gt; M : Toggle speaker mute state</li>
              <li>&gt; H : Mount Root Directory (/)</li>
            </ul>
          </section>

          <section className="bezel-panel p-3 sm:p-4">
            <h2 className="border-b border-[#666258] pb-1.5 text-xs font-bold tracking-wider text-[#ffcf7b]">
              02. VALID VOLUME MOUNTS
            </h2>
            <ul className="mt-2.5 space-y-2 text-xs">
              <li className="flex items-center justify-between border border-[#666258] p-2">
                <span className="text-[#9dff7a]">/</span>
                <span className="text-[#b7ae9c]">Root Volume Index</span>
              </li>
              <li className="flex items-center justify-between border border-[#666258] p-2">
                <span className="text-[#9dff7a]">/docs</span>
                <span className="text-[#b7ae9c]">Operator Manual</span>
              </li>
              <li className="flex items-center justify-between border border-[#666258] p-2">
                <span className="text-[#9dff7a]">/system</span>
                <span className="text-[#b7ae9c]">Hardware Telemetry</span>
              </li>
              <li className="flex items-center justify-between border border-[#666258] p-2">
                <span className="text-[#9dff7a]">/archive</span>
                <span className="text-[#b7ae9c]">Tape &amp; Log Archive</span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </WorkstationFrame>
  );
}
