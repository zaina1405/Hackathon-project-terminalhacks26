import { useEffect, useState } from "react";
import { getSettings, speedRate, type Settings } from "./settings";

export function resolveCompanionVoice(voices: SpeechSynthesisVoice[], uri: string): SpeechSynthesisVoice | undefined {
  if (!uri) return undefined; // Let the device use its own default.
  return voices.find((voice) => voice.voiceURI === uri);
}

/** Called only by browser interactions, never during SSR. */
export function companionUtterance(text: string, settings: Settings = getSettings()): SpeechSynthesisUtterance {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = speedRate[settings.voiceSpeed];
  utterance.pitch = settings.voicePitch;
  const voice = resolveCompanionVoice(window.speechSynthesis.getVoices(), settings.voiceURI);
  if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
  return utterance;
}

export function useAvailableVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
    setSupported(true);
    const synth = window.speechSynthesis;
    const update = () => {
      const unique = new Map(synth.getVoices().map((voice) => [voice.voiceURI, voice]));
      setVoices([...unique.values()].sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name)));
    };
    update();
    synth.addEventListener("voiceschanged", update);
    return () => synth.removeEventListener("voiceschanged", update);
  }, []);
  return { voices, supported };
}