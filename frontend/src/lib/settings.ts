// App settings (Sam's personality/level, voice, mic, layout). localStorage store so the backend can take over later.
import { useSyncExternalStore } from "react";
import { personalities, levels, type Personality, type Level } from "./persona";

export type VoiceSpeed = "slow" | "normal" | "fast";
export interface Settings {
  personality: Personality; level: Level;
  voiceOn: boolean; voiceSpeed: VoiceSpeed; voiceURI: string; voicePitch: number; micLang: string;
  showTranscript: boolean; spaceToTalk: boolean;
  soundEffects: boolean;
  mascot: "duck" | "anime";
  kawaiiWebsite: boolean;
  presentationMode: boolean;
}
export const DEFAULT_SETTINGS: Settings = {
  personality: "curious", level: "highschool",
  voiceOn: true, voiceSpeed: "normal", voiceURI: "", voicePitch: 1.3, micLang: "en-US",
  showTranscript: true, spaceToTalk: true,
  soundEffects: false,
  mascot: "duck",
  kawaiiWebsite: false,
  presentationMode: false,
};
export const speedRate: Record<VoiceSpeed, number> = { slow: 0.85, normal: 1.05, fast: 1.3 };
export const micLangs = [
  { id: "en-US", name: "English (US)" }, { id: "en-GB", name: "English (UK)" }, { id: "es-ES", name: "Español" },
  { id: "fr-FR", name: "Français" }, { id: "de-DE", name: "Deutsch" }, { id: "hi-IN", name: "हिन्दी" },
  { id: "zh-CN", name: "中文" }, { id: "ar-SA", name: "العربية" },
];

const KEY = "quackback.settings";
const OLD = "quackback:persona";
const listeners = new Set<() => void>();
let cacheRaw: string | null | undefined, cache = DEFAULT_SETTINGS;
function clean(v: Partial<Settings>): Settings {
  const s = { ...DEFAULT_SETTINGS, ...v };
  if (!personalities.some((p) => p.id === s.personality)) s.personality = DEFAULT_SETTINGS.personality;
  if (!levels.some((l) => l.id === s.level)) s.level = DEFAULT_SETTINGS.level;
  if (!(s.voiceSpeed in speedRate)) s.voiceSpeed = "normal";
  if (typeof s.voiceURI !== "string") s.voiceURI = "";
  if (typeof s.voicePitch !== "number" || !Number.isFinite(s.voicePitch)) s.voicePitch = DEFAULT_SETTINGS.voicePitch;
  s.voicePitch = Math.min(2, Math.max(0.5, s.voicePitch));
  if (!micLangs.some((l) => l.id === s.micLang)) s.micLang = "en-US";
  if (s.mascot !== "anime") s.mascot = "duck";
  s.kawaiiWebsite = s.kawaiiWebsite === true;
  s.presentationMode = s.presentationMode === true;
  return s;
}
export function getSettings(): Settings {
  const raw = localStorage.getItem(KEY) ?? localStorage.getItem(OLD);
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try { cache = clean(raw ? (JSON.parse(raw) as Partial<Settings>) : {}); } catch { cache = DEFAULT_SETTINGS; }
  }
  return cache;
}
function subscribe(cb: () => void) {
  listeners.add(cb); window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
}
export function setSettings(patch: Partial<Settings>) {
  localStorage.setItem(KEY, JSON.stringify(clean({ ...getSettings(), ...patch }))); listeners.forEach((l) => l());
}
export function resetSettings() { localStorage.removeItem(KEY); localStorage.removeItem(OLD); listeners.forEach((l) => l()); }
export const useSettings = () => useSyncExternalStore(subscribe, getSettings, () => DEFAULT_SETTINGS);
