import { useEffect, useRef, useState } from "react";

type Recognition = { start: () => void; stop: () => void; abort: () => void; lang: string; interimResults: boolean; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
export function useTopicMic(onText: (text: string) => void, language: string) {
  const [supported, setSupported] = useState(false), [listening, setListening] = useState(false), [error, setError] = useState("");
  const active = useRef<Recognition | null>(null);
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setSupported(false); // Voice input comes from VoiceOS; the browser mic is off.
    return () => active.current?.abort();
  }, []);
  const toggle = () => {
    if (listening) { active.current?.stop(); return; }
    const w = window as unknown as Record<string, new () => Recognition>;
    const Ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]; if (!Ctor) return;
    const recognition = new Ctor(); recognition.lang = language; recognition.interimResults = false;
    recognition.onresult = (event) => { const text = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" ").trim(); if (text) onText(text); };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => { setListening(false); setError("Couldn't use the mic. Allow microphone access or type your topic."); };
    active.current = recognition; setError("");
    try { recognition.start(); setListening(true); } catch { setError("Couldn't start the mic. Type your topic instead."); }
  };
  return { supported, listening, error, toggle };
}