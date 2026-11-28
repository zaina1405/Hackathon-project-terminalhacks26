import { useEffect, useState } from "react";
import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSettings, setSettings, type VoiceSpeed } from "@/lib/settings";
import { companionUtterance, useAvailableVoices } from "@/lib/speech";
import { useNameCopy } from "@/lib/companion-name";

export function CompanionVoiceSettings() {
  const settings = useSettings();
  const nameCopy = useNameCopy();
  const { voices, supported } = useAvailableVoices();
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const unavailable = Boolean(settings.voiceURI && !voices.some((v) => v.voiceURI === settings.voiceURI));
  useEffect(() => () => { window.speechSynthesis?.cancel(); }, []);
  const stop = () => { window.speechSynthesis?.cancel(); setPlaying(false); };
  const preview = () => {
    if (!supported) return;
    stop(); setError("");
    const utterance = companionUtterance(nameCopy("Hi, I'm Sam! What are we learning today? Explain it to me in your own words."), settings);
    utterance.onstart = () => setPlaying(true);
    utterance.onend = () => setPlaying(false);
    utterance.onerror = (event) => {
      setPlaying(false);
      if (event.error !== "canceled" && event.error !== "interrupted") setError("This voice couldn't play. Try another voice or your device default.");
    };
    window.speechSynthesis.speak(utterance);
  };
  const speeds: VoiceSpeed[] = ["slow", "normal", "fast"];
  return <div className="space-y-4 py-3">
    <label className="block">
      <span className="mb-2 block font-medium">{nameCopy("Sam's voice")}</span>
      <select aria-label="Companion voice" value={settings.voiceURI} disabled={!supported} onChange={(event) => { stop(); setSettings({ voiceURI: event.target.value }); }} className="h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm outline-hidden focus:ring-2 focus:ring-ring">
        <option value="">Device default</option>
        {unavailable && <option value={settings.voiceURI}>Saved voice unavailable — using device default</option>}
        {voices.map((voice) => <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} · {voice.lang}</option>)}
      </select>
    </label>
    {!supported ? <p className="text-sm text-muted-foreground">Spoken voices aren’t available in this browser.</p>
      : voices.length === 0 ? <p className="text-sm text-muted-foreground">No named voices available yet. Your device default will be used.</p>
      : unavailable ? <p role="status" className="text-sm text-muted-foreground">Your saved voice isn’t on this device. Your device default will be used.</p> : null}
    <div>
      <p className="mb-2 font-medium">Talking speed</p>
      <div className="grid grid-cols-3 gap-2" aria-label="Talking speed">
        {speeds.map((speed) => <Button key={speed} variant={settings.voiceSpeed === speed ? "default" : "secondary"} aria-pressed={settings.voiceSpeed === speed} className="capitalize" onClick={() => { stop(); setSettings({ voiceSpeed: speed }); }}>{speed}</Button>)}
      </div>
    </div>
    <label className="block">
      <span className="flex items-center justify-between font-medium"><span>Pitch</span><output className="w-12 text-right font-mono text-sm text-muted-foreground">{settings.voicePitch.toFixed(1)}</output></span>
      <input aria-label="Voice pitch" type="range" min="0.5" max="2" step="0.1" value={settings.voicePitch} onChange={(event) => { stop(); setSettings({ voicePitch: Number(event.target.value) }); }} className="mt-3 h-5 w-full accent-primary" />
      <span className="flex justify-between text-xs text-muted-foreground"><span>Lower</span><span>Higher</span></span>
    </label>
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" disabled={!supported} onClick={playing ? stop : preview}>{playing ? <Square /> : <Play />}{playing ? "Stop preview" : "Preview voice"}</Button>
      <Button variant="ghost" onClick={() => { stop(); setSettings({ voiceURI: "", voicePitch: 1.3, voiceSpeed: "normal" }); }}>Reset voice</Button>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}