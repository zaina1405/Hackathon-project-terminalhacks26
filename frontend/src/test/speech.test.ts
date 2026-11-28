import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, getSettings, setSettings } from "@/lib/settings";
import { companionUtterance, resolveCompanionVoice } from "@/lib/speech";

const voice: SpeechSynthesisVoice = { name: "Study Voice", voiceURI: "study-voice", lang: "en-GB", default: false, localService: true };
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("SpeechSynthesisUtterance", class {
    text: string; rate = 1; pitch = 1; voice: SpeechSynthesisVoice | null = null; lang = "";
    constructor(text: string) { this.text = text; }
  });
  vi.stubGlobal("speechSynthesis", { getVoices: () => [voice] });
});
afterEach(() => vi.unstubAllGlobals());

it("applies the selected voice, its language, pitch and talking speed", () => {
  const utterance = companionUtterance("Let's learn", { ...DEFAULT_SETTINGS, voiceURI: "study-voice", voicePitch: 0.8, voiceSpeed: "slow" });
  expect(utterance.voice).toBe(voice);
  expect(utterance.lang).toBe("en-GB");
  expect(utterance.pitch).toBe(0.8);
  expect(utterance.rate).toBe(0.85);
});
it("uses device default when a saved voice is unavailable or not selected", () => {
  expect(resolveCompanionVoice([voice], "missing-voice")).toBeUndefined();
  expect(resolveCompanionVoice([voice], "")).toBeUndefined();
  expect(companionUtterance("Hi", { ...DEFAULT_SETTINGS, voiceURI: "missing-voice" }).voice).toBeNull();
});
it("persists voice preferences and applies them to the next reply", () => {
  setSettings({ voiceURI: "study-voice", voicePitch: 1.7, voiceSpeed: "fast" });
  const saved = JSON.parse(localStorage.getItem("quackback.settings") ?? "{}");
  expect(saved.voiceURI).toBe("study-voice");
  expect(saved.voicePitch).toBe(1.7);
  const utterance = companionUtterance("Next reply");
  expect(utterance.voice).toBe(voice);
  expect(utterance.pitch).toBe(1.7);
  expect(utterance.rate).toBe(1.3);
});
it("keeps pitch within 0.5 to 2 and rejects invalid saved pitch", () => {
  setSettings({ voicePitch: 9 });
  expect(getSettings().voicePitch).toBe(2);
  setSettings({ voicePitch: -1 });
  expect(getSettings().voicePitch).toBe(0.5);
  setSettings({ voicePitch: NaN });
  expect(getSettings().voicePitch).toBe(1.3);
});
it("migrates existing settings without losing the previous talking speed", () => {
  localStorage.setItem("quackback.settings", JSON.stringify({ voiceSpeed: "slow", voiceOn: false }));
  expect(getSettings().voiceURI).toBe("");
  expect(getSettings().voicePitch).toBe(1.3);
  expect(getSettings().voiceSpeed).toBe("slow");
  expect(getSettings().voiceOn).toBe(false);
});