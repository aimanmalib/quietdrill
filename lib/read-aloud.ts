// Read aloud (PRD 5.10): which voice may read a step, and the words it reads. Pure functions, no browser needed.
// Only a voice on the device itself is used. A voice with `localService` false is a network service: the browser would
// send the step text to another server, and this site sends nothing anywhere (H7). No such voice = no read-aloud at all.

/** The parts of SpeechSynthesisVoice this file reads. */
export type VoiceLike = { lang: string; localService: boolean; default: boolean };

/** "en-US", "en_US" and "EN" all give "en". */
export const primaryLanguage = (tag: string) => tag.trim().toLowerCase().split(/[-_]/)[0];

/** A voice on this device that speaks the page language, the device's default first; null when there is none. */
export function pickVoice<V extends VoiceLike>(voices: readonly V[], lang: string): V | null {
  const want = primaryLanguage(lang);
  if (!want) return null;
  const fits = voices.filter((voice) => voice.localService === true && primaryLanguage(voice.lang) === want);
  return fits.find((voice) => voice.default) ?? fits[0] ?? null;
}

/** The heading and sentences of a step as one text, with a full stop after a heading that has none, so the voice pauses. */
export function speechText(parts: readonly string[]) {
  return parts
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => (/[.!?:]$/.test(part) ? part : `${part}.`))
    .join(" ");
}
