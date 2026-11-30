# haX.baby 404 Hackathon — Submission Copy

## 1. Short Project Story

**Chosen World:** `FILE 04-C: Old Computer` ("Insert Disk 404")  
**Project Title:** **KESTREL BIOS // DISK SALVAGE UTILITY v2.4 (ERROR 0x194)**

Instead of displaying a generic error card, every missing URL on Kestrel OS drops the visitor into **Cylinder 404 (`Sector 0x194`)**: an early-1990s amber-phosphor disk salvage firmware mounted in read-only recovery mode on Volume `A: (/dev/hda0)`.

The lost destination represents a quarantined disk sector where unmapped paths are trapped safely so the primary filesystem never panics. Visitors immediately see in plain English why the requested path failed (`HTTP 404`), receive a smart **Probable Mount Target** parsed from their mistyped URL segments (matching against real mounted routes `/`, `/docs`, `/system`, `/archive`), and have an unmistakable `#9dff7a` **`[H] MOUNT ROOT DIRECTORY (/)`** escape link that works even in a fresh browser tab with zero history.

For explorers who stick around, the utility offers real keyboard-first workstation controls (`ArrowUp`/`ArrowDown`, `Tab`, `Enter`, `R`, `F`/`FSCK`, `M`, `H`), a bad-sector reconstruction pass on `QUARANTINE.0x194` that decodes corrupted hex into a Kestrel-92 hardware schematic, a hidden `SYSOP_NOTE.ASC` file unlocked via `FSCK`, multi-visit `localStorage` telemetry that escalates diagnostic warnings on repeat visits, and a muted-by-default Web Audio API drive-seek synthesizer.

It was built from scratch with **Next.js App Router (`src/app/not-found.tsx`)**, **TypeScript**, **Tailwind CSS**, and Vercel's official **Geist** font family (`Geist Pixel`, `Geist Mono`, `Geist` via `next/font/google`), ensuring genuine HTTP `404` responses on both shallow and deeply nested missing routes.

---

## 2. Honest AI Disclosure & Asset Credits

- **AI Tools Used:**
  - **Antigravity (Gemini AI coding assistant):** Used to scaffold the Next.js App Router project, author TypeScript components (`RecoveryDeck`, `WorkstationFrame`, `route-matcher`, `sound-synth`, `boot-telemetry`), write CRT phosphor CSS with `prefers-reduced-motion` fallbacks, verify production builds and HTTP `404` headers, and draft `README.md` and `SUBMISSION.md`.
- **Frameworks, Fonts & Open-Source Libraries:**
  - **Next.js** (MIT)
  - **React & React DOM** (MIT)
  - **Tailwind CSS** (MIT)
  - **Geist, Geist Mono & Geist Pixel** by Vercel via `next/font/google` (SIL Open Font License)
  - **Canvas UI `VHS` (`@canvas-ui/vhs-react`)** WebGL2 CRT/VHS shader component (`src/components/canvasui/VHS.tsx`)
- **Media, Audio & Trackers:**
  - Zero external audio files, images, icon packs, or analytics/tracking scripts. All sound effects are synthesized client-side via the browser's Web Audio API (starting muted by default), and all hardware frames and schematics are rendered via CSS and ASCII/Unicode text.

---

## 3. 60-Second Walkthrough Script

- **0:00 – 0:12 | Root Volume & True HTTP 404 Proof:**  
  Start on `/` (`KESTREL OS v2.4 // ROOT VOLUME A:`) showing the healthy `200 OK` mount. Open Chrome DevTools → **Network** → filter by **Doc**. Click `/ghost-sector` (shallow) and `/deep/lost/sector` (nested) — show both returning genuine **HTTP `404`** document status with zero console errors while displaying the exact requested `pathname`.
- **0:12 – 0:25 | Helpfulness & Probable Mount Target:**  
  Visit `/docz/boot-manual` to show the **Probable Mount Target** parser automatically suggesting `/docs (OPERATOR MANUAL)` alongside the high-contrast `#9dff7a` **`[H] MOUNT ROOT DIRECTORY (/)`** escape link.
- **0:25 – 0:45 | Sector Reconstruction, FSCK Secret & Audio Toggle:**  
  Press `M` to unmute the drive-seek Web Audio ticks. Use `ArrowDown` to select `QUARANTINE.0x194` and press `R` (or click `[R] REPAIR BAD SECTOR`) to watch the 4-pass sector reconstruction decode the hex dump into the Kestrel-92 ASCII schematic. Type `FSCK` (or press `F`) to unlock and inspect the hidden `SYSOP_NOTE.ASC` record, and reload to show multi-visit `localStorage` boot telemetry escalation.
- **0:45 – 0:60 | Accessibility, Responsive Check & Fresh-Tab Escape:**  
  Resize viewport to `360px` width to show stacked zero-overflow panels, press `Tab` across controls to highlight crisp `#9dff7a` focus rings, toggle `prefers-reduced-motion` to show static phosphor rendering, and open **`[H] MOUNT ROOT DIRECTORY (/)`** in a brand-new tab with zero history to return cleanly to `/` (`200 OK`).

