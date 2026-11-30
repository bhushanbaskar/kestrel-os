"use client";

class KestrelAudioSynth {
  private ctx: AudioContext | null = null;
  private muted = true;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (!nextMuted) {
      this.playTone(520, 0.045, "square", 0.035);
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0
  ): void {
    if (this.muted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const startAt = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startAt);
      osc.stop(startAt + durationSec + 0.01);
    } catch {
      // Ignore audio hardware restrictions silently
    }
  }

  public playSeekTick(): void {
    this.playTone(210, 0.024, "triangle", 0.045);
  }

  public playRepairStep(): void {
    this.playTone(340, 0.032, "square", 0.028);
  }

  public playRepairComplete(): void {
    this.playTone(523.25, 0.065, "square", 0.035, 0);
    this.playTone(783.99, 0.095, "square", 0.035, 0.07);
  }

  public playFsckUnlock(): void {
    this.playTone(440, 0.045, "square", 0.032, 0);
    this.playTone(587.33, 0.045, "square", 0.032, 0.055);
    this.playTone(880, 0.09, "square", 0.035, 0.11);
  }

  public playErrorBlip(): void {
    this.playTone(155, 0.065, "sawtooth", 0.035);
  }
}

export const kestrelAudio = new KestrelAudioSynth();

