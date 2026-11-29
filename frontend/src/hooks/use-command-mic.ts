import { useEffect, useRef, useState } from "react";

type Recognition = { start(): void; stop(): void; abort(): void; continuous: boolean; interimResults: boolean; lang: string; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((event: { error: string }) => void) | null };

export function useCommandMic(onSubmit: (text: string) => void, lang: string) {
  const callback = useRef(onSubmit);
  callback.current = onSubmit;
  const recognition = useRef<Recognition | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [available, setAvailable] = useState(false);
  const [listening, setListening] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [heard, setHeard] = useState("");
  useEffect(() => {
    const browser = window as unknown as Record<string, unknown>;
    setAvailable(Boolean(browser["SpeechRecognition"] ?? browser["webkitSpeechRecognition"]));
    return () => { if (timer.current) clearTimeout(timer.current); if (recognition.current) { recognition.current.onend = null; recognition.current.abort(); } };
  }, []);
  const toggle = () => {
    if (listening) { recognition.current?.stop(); return; }
    const browser = window as unknown as Record<string, new () => Recognition>;
    const Constructor = browser["SpeechRecognition"] ?? browser["webkitSpeechRecognition"];
    if (!Constructor) return;
    window.speechSynthesis?.cancel();
    const mic = new Constructor();
    let words = "";
    mic.continuous = true; mic.interimResults = true; mic.lang = lang;
    mic.onresult = (event) => {
      words = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" ").trim();
      setDraft(words);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => mic.stop(), 1400);
    };
    mic.onerror = (event) => { words = ""; if (event.error === "aborted") return; setError(event.error === "not-allowed" || event.error === "service-not-allowed" ? "Microphone access is off. Allow it in your browser's address bar, or type your command." : event.error === "no-speech" ? "I didn't hear anything. Try again a little closer to the mic." : event.error === "network" ? "Voice needs an internet connection in this browser. You can still type." : "The microphone stopped. Try again or type."); };
    mic.onend = () => { if (timer.current) clearTimeout(timer.current); setListening(false); setDraft(""); if (words) { setHeard(words); callback.current(words); } };
    recognition.current = mic;
    setError("");
    try { mic.start(); setListening(true); } catch { setError("Couldn't start the microphone."); }
  };
  return { available, listening, draft, error, heard, toggle };
}