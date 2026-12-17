"use client";

// Read a step aloud (PRD 5.10), with a voice on this device only (lib/read-aloud.ts). It is off until the visitor turns it on
// in Display, and it speaks only when its button is pressed. It is separate from the Sound dial and never touches lib/drill.
// Stop, Esc, Next, Back and a pause all take the step off the screen, and that ends the reading (see the cleanup below).
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import displayData from "@/data/display.json";
import { useT } from "@/components/kit/providers";
import { Button } from "@/components/ui/button";
import { pickVoice } from "@/lib/read-aloud";

const ATTRIBUTE = "data-speech";

function subscribeSetting(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [ATTRIBUTE] });
  return () => observer.disconnect();
}

/** True when Display has "Read steps aloud" on. lib/display.ts writes the setting onto <html>. */
export function useSpeechSetting() {
  return useSyncExternalStore(subscribeSetting, () => document.documentElement.getAttribute(ATTRIBUTE) === "on", () => false);
}

const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

/** A voice on this device for the page language, or null. The list can arrive after the page opens, so it is read again on voiceschanged. */
export function useLocalVoice(lang: string) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    const speech = synth();
    if (!speech) return;
    const update = () => setVoice(pickVoice(speech.getVoices(), lang));
    update();
    speech.addEventListener("voiceschanged", update);
    return () => speech.removeEventListener("voiceschanged", update);
  }, [lang]);
  return voice;
}

/** The button under a step. `text` is what the step shows; `step` changing ends the reading. */
export function ReadButton({ text, step, className }: { text: string; step: string; className: string }) {
  const { t, locale } = useT();
  const on = useSpeechSetting();
  const voice = useLocalVoice(locale);
  const [speaking, setSpeaking] = useState(false);
  const current = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = () => {
    if (!current.current) return;
    current.current = null;
    synth()?.cancel();
    setSpeaking(false);
  };
  const stopRef = useRef(stop);
  stopRef.current = stop;

  // A new step, leaving the step (Stop, Esc, pause, the end) or the page: whatever is being read stops.
  useEffect(() => () => stopRef.current(), [step]);
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && stopRef.current();
    const onLeave = () => stopRef.current();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onLeave);
    };
  }, []);

  if (!on || !voice) return null;

  const read = () => {
    const speech = synth();
    if (!speech) return;
    if (speaking) return stop();
    const utterance = new SpeechSynthesisUtterance(text);
    // Always set: with no voice, the browser picks its own default, which can be a network voice.
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = displayData.readAloud.rate;
    utterance.volume = displayData.readAloud.volume;
    const done = () => {
      if (current.current !== utterance) return;
      current.current = null;
      setSpeaking(false);
    };
    utterance.onend = done;
    utterance.onerror = done;
    speech.cancel();
    current.current = utterance;
    speech.speak(utterance);
    setSpeaking(true);
  };

  return (
    <Button type="button" variant="outline" className={className} onClick={read} data-testid="read-step">
      {t(speaking ? "drill.read.stop" : "drill.read.start")}
    </Button>
  );
}
