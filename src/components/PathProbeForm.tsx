"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function PathProbeForm() {
  const router = useRouter();
  const [rawPath, setRawPath] = useState("/cylinder-404/lost-sector");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = rawPath.trim();
    if (!trimmed) return;
    const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    router.push(normalized);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label
        htmlFor="sector-probe-input"
        className="block text-[11px] font-semibold tracking-wider text-[#ffcf7b]"
      >
        MANUAL SEEK PATH PROBE:
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="sector-probe-input"
          type="text"
          value={rawPath}
          onChange={(e) => setRawPath(e.target.value)}
          placeholder="/missing/path"
          className="min-w-0 flex-1 border border-[#666258] bg-[#1a1a16] px-2.5 py-1.5 text-xs text-[#ffcf7b] placeholder:text-[#666258]"
        />
        <button
          type="submit"
          className="cursor-pointer border border-[#ffcf7b] bg-[#26251e] px-3 py-1.5 text-xs font-semibold text-[#ffcf7b] transition-colors hover:bg-[#ffcf7b] hover:text-[#1a1a16]"
        >
          SEEK
        </button>
      </div>
    </form>
  );
}

