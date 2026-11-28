import { getSettings } from "./settings";

type Cue = "quack" | "splash" | "victory" | "level";
let context: AudioContext | null = null;

/** Sound is synthesized locally, starts only after interaction, and never records audio. */
export function primeSound() {
  if (!getSettings().soundEffects || !("AudioContext" in window)) return;
  try { context ??= new AudioContext(); void context.resume().catch(() => {}); } catch { /* unsupported */ }
}
export function playCue(cue: Cue) {
  if (!getSettings().soundEffects || !context || context.state !== "running") return;
  try {
    const ctx = context;
    const notes = cue === "victory" ? [523, 659, 784] : cue === "level" ? [392, 523, 659, 1046] : cue === "quack" ? [360, 240] : [180, 260, 160];
    notes.forEach((frequency, i) => {
      const oscillator = ctx.createOscillator(), gain = ctx.createGain();
      const start = ctx.currentTime + i * 0.11;
      oscillator.type = cue === "quack" ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * (cue === "splash" ? 0.3 : 0.85), start + 0.16);
      gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(0.07, start + 0.01); gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start(start); oscillator.stop(start + 0.21);
    });
  } catch { /* sound must never interrupt a session */ }
}