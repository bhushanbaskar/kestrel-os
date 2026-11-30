import Link from "next/link";
import { WorkstationFrame } from "@/components/WorkstationFrame";
import { MOUNTED_ROUTES } from "@/lib/route-matcher";
import { PathProbeForm } from "@/components/PathProbeForm";

const FAULT_PROBES = [
  {
    href: "/ghost-sector",
    label: "SHALLOW MISSING SECTOR",
    code: "HTTP 404",
    note: "Tests single-segment missing route handling.",
  },
  {
    href: "/deep/lost/sector",
    label: "NESTED MISSING PATH",
    code: "HTTP 404",
    note: "Tests multi-segment nested route fallback.",
  },
  {
    href: "/docz/boot-manual",
    label: "TYPO MOUNT TARGET",
    code: "HTTP 404",
    note: "Tests probable mount resolution toward /docs.",
  },
];

export default function HomePage() {
  return (
    <WorkstationFrame
      title="KESTREL OS v2.4 // ROOT VOLUME A:"
      devicePath="/dev/hda0"
      statusLabel="MOUNTED [200 OK]"
      statusTone="inode"
    >
      <div className="space-y-5">
        {/* Volume Banner */}
        <section className="bezel-panel p-3 sm:p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#666258] pb-2">
            <h1 className="text-base font-bold tracking-wide text-[#9dff7a] phosphor-inode sm:text-lg">
              VOLUME A: (/dev/hda0) — HEALTHY MOUNT
            </h1>
            <span className="text-xs text-[#b7ae9c]">
              CHS 615/4/17 // 4096 BYTES/BLOCK
            </span>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[#ffcf7b]">
            Root filesystem mounted in read-write mode. All core system
            partitions passed cylinder parity verification. Select a mounted
            directory below or test an unmapped sector address to invoke the
            Disk Salvage Utility.
            <span className="crt-cursor ml-1.5" aria-hidden="true" />
          </p>
        </section>

        {/* Two-Pane Directory + Fault Probe Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Mounted Directories */}
          <section
            className="bezel-panel flex flex-col justify-between p-3 sm:p-4 md:col-span-7"
            aria-labelledby="mounted-dirs-heading"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#666258] pb-2">
                <h2
                  id="mounted-dirs-heading"
                  className="text-xs font-bold tracking-widest text-[#ffcf7b]"
                >
                  MOUNTED DIRECTORIES (READABLE INODES)
                </h2>
                <span className="text-xs text-[#9dff7a]">4 ACTIVE</span>
              </div>

              <ul className="mt-3 divide-y divide-[#666258]/60">
                {MOUNTED_ROUTES.map((route) => (
                  <li key={route.path} className="py-2.5 first:pt-1 last:pb-1">
                    <Link
                      href={route.path}
                      className="group flex flex-col gap-1 border border-transparent p-2 transition-colors hover:border-[#9dff7a] hover:bg-[#26251e]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#9dff7a] group-hover:underline">
                          {route.path === "/" ? "/ (ROOT)" : route.path}
                        </span>
                        <span className="text-xs text-[#b7ae9c]">
                          {route.device}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[#ffcf7b]">{route.label}</span>
                        <span className="text-[#b7ae9c]">[200 OK]</span>
                      </div>
                      <p className="text-xs text-[#b7ae9c]">{route.summary}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 border-t border-[#666258] pt-3 text-xs text-[#b7ae9c]">
              SUPERBLOCK CRC: <span className="text-[#9dff7a]">0x8F41A20C</span>{" "}
              {"//"} BAD SECTORS MASKED: <span className="text-[#ffcf7b]">0x194</span>
            </div>
          </section>

          {/* Unmapped Sector Probes */}
          <section
            className="bezel-panel flex flex-col justify-between p-3 sm:p-4 md:col-span-5"
            aria-labelledby="fault-probe-heading"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#666258] pb-2">
                <h2
                  id="fault-probe-heading"
                  className="text-xs font-bold tracking-widest text-[#ffcf7b]"
                >
                  DIAGNOSTIC FAULT PROBES (404 TEST)
                </h2>
                <span className="text-xs text-[#ffcf7b]">SECTOR 0x194</span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#b7ae9c]">
                Navigate to any unmapped address below to boot{" "}
                <span className="text-[#ffcf7b]">
                  KESTREL BIOS // DISK SALVAGE UTILITY v2.4
                </span>{" "}
                with a genuine HTTP <span className="text-[#ffcf7b]">404</span>{" "}
                response.
              </p>

              <ul className="mt-3 space-y-2">
                {FAULT_PROBES.map((probe) => (
                  <li key={probe.href}>
                    <Link
                      href={probe.href}
                      className="block border border-[#666258] bg-[#1a1a16] p-2.5 transition-colors hover:border-[#ffcf7b] hover:bg-[#26251e]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="break-all text-xs font-semibold text-[#ffcf7b]">
                          {probe.href}
                        </span>
                        <span className="border border-[#666258] px-1.5 py-0.5 text-[11px] text-[#ffcf7b]">
                          {probe.code}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#b7ae9c]">
                        {probe.label} — {probe.note}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 border-t border-[#666258] pt-3">
              <PathProbeForm />
            </div>
          </section>
        </div>
      </div>
    </WorkstationFrame>
  );
}
