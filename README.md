# KESTREL BIOS // DISK SALVAGE UTILITY v2.4 (ERROR 0x194)

**World Brief:** `FILE 04-C: Old Computer` ("Insert Disk 404")  
**Event:** haX.baby 404 Hackathon

---

## World Concept

**Kestrel-92** is an early-1990s amber-phosphor workstation running **Kestrel OS v2.4** on Volume `A: (/dev/hda0)`. When a visitor requests a non-existent URL—whether a single missing segment or a deeply nested path—the server responds with a genuine **HTTP `404`** and drops the workstation into **KESTREL BIOS // DISK SALVAGE UTILITY v2.4**, a read-only emergency sector-recovery console mounted at Cylinder 404 (`Sector 0x194`).

Visitors are never trapped in a cryptic shell: the screen immediately explains in plain English that the requested path does not exist, highlights a smart **Probable Mount Target** parsed from the broken URL, provides an unmistakable `#9dff7a` **`[H] MOUNT ROOT DIRECTORY (/)`** escape link safe for fresh browser tabs with zero history, and invites curious explorers to inspect surviving files, reconstruct `QUARANTINE.0x194`, run `FSCK`, or toggle synthesized hardware audio.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + custom CRT phosphor bezel CSS (`#1a1a16`, `#ffcf7b`, `#666258`, `#9dff7a`)
- **Typography:** Official Vercel font suite (`Geist Pixel` for retro CRT display headers, `Geist Mono` for terminal listings/hex dumps, `Geist` for plain-English guidance) self-hosted via `next/font/google` with system monospace/sans fallbacks
- **Audio:** Zero-asset Web Audio API oscillator synth (starts 100% muted on load)
- **Persistence:** Client-side `localStorage` boot-count telemetry (`1st`, `2nd`, `3rd+` visit escalation)

---

## Local Setup & Commands

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Lint and build production bundle
npm run lint
npm run build

# Start production server
npm run start
```

---

## How True HTTP `404` Routing Works

This application uses the Next.js App Router native [`src/app/not-found.tsx`](src/app/not-found.tsx) boundary:

1. **Active `200 OK` Mounts:**
   - `/` ([`src/app/page.tsx`](src/app/page.tsx)) — Root Volume (`/dev/hda0`)
   - `/docs` ([`src/app/docs/page.tsx`](src/app/docs/page.tsx)) — Operator Manual
   - `/system` ([`src/app/system/page.tsx`](src/app/system/page.tsx)) — Hardware Telemetry
   - `/archive` ([`src/app/archive/page.tsx`](src/app/archive/page.tsx)) — Disk Archive
2. **True `404` Fallback (`src/app/not-found.tsx`):**
   - There are **no** `redirect('/404')` rules, **no** `200 OK` error rewrites, and **no** unguarded `[...slug]` catch-all routes.
   - Any unmatched top-level path (e.g., `/this-route-does-not-exist`) or nested path (e.g., `/deep/nested/missing-route`) renders `src/app/not-found.tsx` directly with an HTTP **`404`** document status.
   - Inside `not-found.tsx`, the client component [`src/components/RecoveryDeck.tsx`](src/components/RecoveryDeck.tsx) reads `usePathname()` from `next/navigation` to display the exact requested path and compute a probable valid mount target.

### Verifying HTTP `404` Status Codes

With the production server running (`npm run start`):

```bash
curl -I http://localhost:3000/
curl -I http://localhost:3000/this-route-does-not-exist
curl -I http://localhost:3000/deep/nested/missing-route
```

- `/` returns `HTTP/1.1 200 OK`
- `/this-route-does-not-exist` returns `HTTP/1.1 404 Not Found`
- `/deep/nested/missing-route` returns `HTTP/1.1 404 Not Found`

---

## Accessibility & Interactions

- **Keyboard Navigation:**
  - `Tab`: Full native focus traversal across links, file tabs, and hardware controls with `#9dff7a` focus outlines.
  - `ArrowUp` / `ArrowDown` / `Home` / `End`: Move through surviving directory entries (`BOOT.LOG`, `MANIFEST.SYS`, `QUARANTINE.0x194`, `RECOVERY.TXT`, `ROOT_DIR/`).
  - `Enter` / `Space`: Inspect selected file, trigger repair on `QUARANTINE.0x194`, or mount `/` on `ROOT_DIR/`.
  - `R`: Reconstruct bad sector `QUARANTINE.0x194` to reveal the Kestrel-92 ASCII schematic.
  - `F` or typing `FSCK`: Run filesystem verification and unlock the hidden `SYSOP_NOTE.ASC` record.
  - `M`: Toggle synthesized Web Audio hardware ticks (muted by default).
  - `H`: Immediately mount Root Directory (`/`).
- **Reduced Motion:** `prefers-reduced-motion: reduce` disables scanline overlays, phosphor glow bloom, cursor blink, and stepped repair animation timing while keeping every feature functional.
- **Responsive Layout:** Adapts cleanly from `360px` mobile viewports (stacked single-column hardware panels, zero horizontal page overflow) to two-pane desktop workstations.

---

## Open-Source & AI Disclosure

- **AI Assistance:** Built with **Antigravity (Gemini AI coding assistant)** for Next.js App Router architecture, TypeScript component engineering, keyboard/ARIA accessibility wiring, route-guessing logic, Web Audio synthesis, and documentation drafting.
- **Open-Source Frameworks & Assets:**
  - [Next.js](https://nextjs.org/) (MIT License)
  - [React](https://react.dev/) (MIT License)
  - [Tailwind CSS](https://tailwindcss.com/) (MIT License)
  - [Geist, Geist Mono & Geist Pixel](https://vercel.com/font) by Vercel via `next/font/google` (SIL Open Font License)
  - Canvas UI WebGL2 `VHS` component (`@canvas-ui/vhs-react`) for tape wave, head-switch noise, chroma bloom, grain, and scanlines
  - All workstation chrome, K-Bit companion pixel art, ASCII schematic art, and Web Audio API sound effects are authored in-code with zero external images, audio files, or tracking scripts.

