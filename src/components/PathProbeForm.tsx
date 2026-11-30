"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function PathProbeForm() {
  const router = useRouter();
  const [rawPath, setRawPath] = useState("/missing/sector-404");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = rawPath.trim();
    if (!trimmed) return;
    const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    router.push(normalized);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-1.5">
      <label
        htmlFor="sector-probe-input"
        className="block text-xs font-semibold text-[#ffcf7b]"
      >
        Or visit any custom URL path:
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="sector-probe-input"
          type="text"
          value={rawPath}
          onChange={(e) => setRawPath(e.target.value)}
          placeholder="/any/missing/path"
          className="min-w-0 flex-1 border border-[#666258] bg-[#161612] px-2.5 py-1.5 text-xs text-[#ffcf7b] placeholder:text-[#666258]"
        />
        <button
          type="submit"
          className="cursor-pointer border border-[#ffcf7b] bg-[#27251d] px-3 py-1.5 text-xs font-semibold text-[#ffcf7b] transition-colors hover:bg-[#ffcf7b] hover:text-[#1a1a16]"
        >
          GO TO URL
        </button>
      </div>
    </form>
  );
}
