"use client";

import { useState, useEffect } from "react";
import { kestrelAudio } from "@/lib/sound-synth";

interface RoboAgentProps {
  mode: "healthy" | "fault";
  eventSignal?: string;
}

const HEALTHY_QUIPS = [
  "K-BIT: All drives humming! Click me to say hi.",
  "K-BIT: Sweeping dust off /dev/hda0... *whirr*",
  "K-BIT: Everything is 200 OK here. Wanna break a link below?",
  "K-BIT: Tip — visit /docs or /system to explore the OS!",
  "K-BIT: Beep boop! Running at a scorching 33 MHz.",
];

const FAULT_QUIPS = [
  "K-BIT: WHOA! Who unplugged Cylinder 404?!",
  "K-BIT: Don't panic! The green button takes us straight Home.",
  "K-BIT: Psst! Click QUARANTINE.0x194 and press R to fix it!",
  "K-BIT: Try pressing F (or typing FSCK) for a secret file!",
  "K-BIT: I dropped a byte over here... found it! Wait, no, that's lint.",
];

function KBitSprite({
  mood,
  facingLeft,
}: {
  mood: "happy" | "alert" | "wink";
  facingLeft: boolean;
}) {
  const eyeColor = mood === "alert" ? "#ffcf7b" : "#9dff7a";
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 16 16"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={`shrink-0 transition-transform ${
        facingLeft ? "-scale-x-100" : ""
      }`}
    >
      {/* Antenna */}
      <rect x="7" y="1" width="2" height="1" fill="#9dff7a" />
      <rect x="7" y="2" width="2" height="1" fill="#666258" />
      {/* Head / CRT Shell */}
      <rect x="3" y="3" width="10" height="8" fill="#ffcf7b" />
      <rect x="4" y="4" width="8" height="6" fill="#1a1a16" />
      {/* Eyes */}
      {mood === "wink" ? (
        <>
          <rect x="5" y="6" width="2" height="1" fill={eyeColor} />
          <rect x="9" y="5" width="2" height="2" fill={eyeColor} />
        </>
      ) : mood === "alert" ? (
        <>
          <rect x="5" y="5" width="2" height="3" fill={eyeColor} />
          <rect x="9" y="5" width="2" height="3" fill={eyeColor} />
        </>
      ) : (
        <>
          <rect x="5" y="5" width="2" height="2" fill={eyeColor} />
          <rect x="9" y="5" width="2" height="2" fill={eyeColor} />
        </>
      )}
      {/* Mouth */}
      <rect x="6" y="8" width="4" height="1" fill="#ffcf7b" />
      {/* Little arms */}
      <rect x="1" y="6" width="2" height="2" fill="#666258" />
      <rect x="13" y="6" width="2" height="2" fill="#666258" />
      {/* Chassis & Treads */}
      <rect x="4" y="11" width="8" height="2" fill="#666258" />
      <rect x="3" y="13" width="4" height="2" fill="#ffcf7b" />
      <rect x="9" y="13" width="4" height="2" fill="#ffcf7b" />
    </svg>
  );
}

export function RoboAgent({ mode, eventSignal }: RoboAgentProps) {
  const quips = mode === "fault" ? FAULT_QUIPS : HEALTHY_QUIPS;
  const [quipIdx, setQuipIdx] = useState(0);
  const [wink, setWink] = useState(false);
  const [facingLeft, setFacingLeft] = useState(false);

  // Flip sprite direction periodically to match patrol sweep
  useEffect(() => {
    const timer = window.setInterval(() => {
      setFacingLeft((prev) => !prev);
    }, 11000);
    return () => window.clearInterval(timer);
  }, []);

  const activeMessage = eventSignal || quips[quipIdx % quips.length];

  function handlePoke() {
    setQuipIdx((prev) => (prev + 1) % quips.length);
    setWink(true);
    kestrelAudio.playSeekTick();
    window.setTimeout(() => setWink(false), 600);
  }

  const spriteMood = wink ? "wink" : mode === "fault" ? "alert" : "happy";

  return (
    <div
      className="relative mt-4 border-t border-[#666258] bg-[#161612] px-2.5 py-2 sm:px-3"
      aria-label="K-Bit workstation companion"
    >
      {/* Mobile-safe compact dock (< 768px): zero overlap, zero overflow */}
      <div className="flex items-center gap-2.5 md:hidden">
        <button
          type="button"
          onClick={handlePoke}
          aria-label="K-Bit helper robot. Tap to cycle message."
          className="robo-bob flex shrink-0 cursor-pointer items-center gap-1.5 border border-[#666258] bg-[#1f1e18] p-1 hover:border-[#9dff7a]"
        >
          <KBitSprite mood={spriteMood} facingLeft={false} />
        </button>
        <button
          type="button"
          onClick={handlePoke}
          className="min-w-0 flex-1 cursor-pointer text-left text-[11px] leading-snug text-[#ffcf7b]"
        >
          {activeMessage}
        </button>
      </div>

      {/* Desktop CRT Patrol Track (>= 768px): K-Bit plays back and forth along the floor */}
      <div className="relative hidden h-11 overflow-hidden md:block">
        <div
          className="absolute inset-x-0 bottom-0 h-px bg-[#666258]/50"
          aria-hidden="true"
        />
        <div className="robo-patrol absolute top-0.5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={handlePoke}
            aria-label="K-Bit helper robot. Click to cycle status quip."
            className="robo-bob group flex cursor-pointer items-center gap-2 border border-[#666258] bg-[#1f1e18] px-2 py-0.5 transition-colors hover:border-[#9dff7a]"
          >
            <KBitSprite mood={spriteMood} facingLeft={facingLeft} />
            <span className="max-w-[225px] truncate text-[11px] text-[#ffcf7b] group-hover:text-[#9dff7a]">
              {activeMessage}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
