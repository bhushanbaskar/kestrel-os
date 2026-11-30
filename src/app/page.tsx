import Link from "next/link";
import { WorkstationFrame } from "@/components/WorkstationFrame";
import { PathProbeForm } from "@/components/PathProbeForm";

const WORKSPACE_SECTIONS = [
  {
    href: "/docs",
    tag: "MANUAL",
    title: "Operator Manual",
    description:
      "Read how Kestrel OS works, valid directories, and keyboard shortcuts.",
  },
  {
    href: "/system",
    tag: "SYSTEM",
    title: "Hardware Telemetry",
    description:
      "Check processor, memory, CRT phosphor specs, and drive health.",
  },
  {
    href: "/archive",
    tag: "ARCHIVE",
    title: "Tape Archive",
    description:
      "Browse clean 1992 system snapshots and verified backup records.",
  },
];

const DEMO_404_ROUTES = [
  { href: "/ghost-sector", label: "/ghost-sector (Shallow 404)" },
  { href: "/deep/lost/sector", label: "/deep/lost/sector (Nested 404)" },
  { href: "/docz/boot-manual", label: "/docz/boot-manual (Typo Hint)" },
];

const KESTREL_CREST = [
  "         /\\",
  "        /oo\\",
  "       /oooo\\",
  "      /oooooo\\",
  "     /oo/--\\oo\\",
  "    /oo/    \\oo\\",
  "   /oo/ K-92 \\oo\\",
  "  /oo/________\\oo\\",
  " /oo/          \\oo\\",
  "/__/            \\__\\",
].join("\n");

export default function HomePage() {
  return (
    <WorkstationFrame
      title="KESTREL-92 // WORKSTATION HOME"
      devicePath="/dev/hda0"
      statusLabel="ONLINE [200 OK]"
      statusTone="inode"
    >
      <div className="space-y-5">
        {/* Prompt Header */}
        <div className="text-xs text-[#c2b8a4]">
          <span className="text-[#9dff7a]">[kestrel@hda0 ~]$</span> neofetch
          --home
        </div>

        {/* Neofetch-inspired Hero Section */}
        <section className="bezel-panel p-3.5 sm:p-5">
          <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
            {/* ASCII Workstation Crest */}
            <div className="flex flex-col items-center justify-center border border-[#666258]/60 bg-[#141410] p-3 md:col-span-5">
              <pre
                aria-hidden="true"
                className="text-[11px] leading-tight text-[#ffcf7b] phosphor-amber sm:text-xs"
              >
                {KESTREL_CREST}
              </pre>
              {/* Retro Calibration Swatches */}
              <div className="mt-3 flex items-center gap-1" aria-hidden="true">
                <span className="h-2.5 w-6 bg-[#9dff7a]" />
                <span className="h-2.5 w-6 bg-[#ffcf7b]" />
                <span className="h-2.5 w-6 bg-[#cfa661]" />
                <span className="h-2.5 w-6 bg-[#666258]" />
              </div>
            </div>

            {/* Clean Welcome & System Summary */}
            <div className="space-y-3 md:col-span-7">
              <div>
                <h1 className="font-display-pixel text-lg font-bold tracking-wide text-[#9dff7a] phosphor-inode sm:text-2xl">
                  WELCOME TO KESTREL OS v2.4
                </h1>
                <p className="font-readable mt-1.5 text-sm leading-relaxed text-[#ffcf7b]">
                  Everything is running normally. This is the healthy home
                  desktop of the Kestrel-92 workstation. Pick a section below to
                  explore, or test what happens when a page goes missing.
                  <span className="crt-cursor ml-1.5" aria-hidden="true" />
                </p>
              </div>

              <dl className="grid grid-cols-1 gap-x-4 gap-y-1 border-t border-[#666258]/70 pt-3 text-xs sm:grid-cols-2">
                <div className="flex gap-2">
                  <dt className="text-[#c2b8a4]">OS:</dt>
                  <dd className="text-[#ffcf7b]">Kestrel OS v2.4</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-[#c2b8a4]">Status:</dt>
                  <dd className="text-[#9dff7a]">Healthy (200 OK)</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-[#c2b8a4]">Display:</dt>
                  <dd className="text-[#ffcf7b]">Amber CRT-14</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-[#c2b8a4]">Storage:</dt>
                  <dd className="text-[#ffcf7b]">/dev/hda0 Mounted</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Simple, Inviting Navigation Cards */}
        <section aria-labelledby="explore-heading">
          <h2
            id="explore-heading"
            className="mb-2.5 text-xs font-bold tracking-widest text-[#c2b8a4]"
          >
            EXPLORE WORKSPACE
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {WORKSPACE_SECTIONS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group bezel-panel flex flex-col justify-between p-3.5 transition-colors hover:border-[#9dff7a] hover:bg-[#24231b]"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#c2b8a4]">{item.tag}</span>
                    <span className="text-[#9dff7a]">{item.href}</span>
                  </div>
                  <h3 className="font-display-pixel mt-1.5 text-base font-bold text-[#ffcf7b] group-hover:text-[#9dff7a]">
                    {item.title}
                  </h3>
                  <p className="font-readable mt-1 text-xs leading-relaxed text-[#c2b8a4]">
                    {item.description}
                  </p>
                </div>
                <div className="mt-3 text-xs font-semibold text-[#9dff7a]">
                  OPEN SECTION &rarr;
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Clear Interactive 404 Demo Launcher */}
        <section
          className="bezel-panel p-3.5 sm:p-4"
          aria-labelledby="try-404-heading"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#666258]/70 pb-2">
            <h2
              id="try-404-heading"
              className="text-xs font-bold tracking-wider text-[#ffcf7b]"
            >
              TRY A MISSING PAGE (TRIGGER HTTP 404 RECOVERY)
            </h2>
            <span className="text-[11px] text-[#c2b8a4]">
              Switches CRT to Fault Mode
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#c2b8a4]">
            Click any broken address below (or type your own) to leave the
            healthy desktop and trigger the noisy, glitching{" "}
            <span className="text-[#ffcf7b]">404 Disk Salvage Utility</span>.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO_404_ROUTES.map((route) => (
              <Link
                key={route.href}
                href={route.href}
                className="border border-[#666258] bg-[#161612] px-2.5 py-1.5 text-xs text-[#ffcf7b] transition-colors hover:border-[#ffcf7b] hover:bg-[#27251d]"
              >
                {route.label}
              </Link>
            ))}
          </div>

          <div className="mt-3 border-t border-[#666258]/70 pt-3">
            <PathProbeForm />
          </div>
        </section>
      </div>
    </WorkstationFrame>
  );
}
