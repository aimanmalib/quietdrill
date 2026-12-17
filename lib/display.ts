import displayData from "@/data/display.json";

// Display settings (PRD 5.10): text size, theme, movement, contrast, letter spacing, and reading steps aloud. They are kept in this browser's localStorage, only after the
// visitor changes one, and never sent anywhere. The choices live in data/display.json.
export type Display = { size: number; theme: string; motion: string; contrast: string; spacing: string; speech: string };

const { storageKey, sizes, themes, motions, contrasts, spacings, speech: speeches } = displayData;
export const displayDefaults: Display = { size: sizes[0], theme: themes[0], motion: motions[0], contrast: contrasts[0], spacing: spacings[0], speech: speeches[0] };

/** Anything unknown, from an older version or a hand edit, falls back to the default. */
export function parseDisplay(raw: string | null): Display {
  let saved: Partial<Record<keyof Display, unknown>> = {};
  try {
    saved = (raw && JSON.parse(raw)) || {};
  } catch {
    // not JSON: start from the defaults
  }
  const pick = <V>(list: V[], value: unknown) => (list.includes(value as V) ? (value as V) : list[0]);
  return { size: pick(sizes, saved.size), theme: pick(themes, saved.theme), motion: pick(motions, saved.motion), contrast: pick(contrasts, saved.contrast), spacing: pick(spacings, saved.spacing), speech: pick(speeches, saved.speech) };
}

export function applyDisplay({ size, theme, motion, contrast, spacing, speech }: Display, root: HTMLElement) {
  const attr = (name: string, value: string, off: string) => (value === off ? root.removeAttribute(name) : root.setAttribute(name, value));
  root.style.fontSize = size === displayDefaults.size ? "" : `${size}%`;
  attr("data-theme", theme, displayDefaults.theme);
  attr("data-motion", motion, displayDefaults.motion);
  attr("data-contrast", contrast, displayDefaults.contrast);
  attr("data-spacing", spacing, displayDefaults.spacing);
  // Read aloud changes nothing on screen until a step is shown; components/drill/read-aloud.tsx reads this attribute.
  attr("data-speech", speech, displayDefaults.speech);
}

// A browser can refuse storage (private windows, blocked site data). The setting then holds until the page closes.
export function readDisplay(): Display {
  try {
    return parseDisplay(window.localStorage.getItem(storageKey));
  } catch {
    return displayDefaults;
  }
}

/** All defaults = nothing to remember, so nothing is kept. */
export function saveDisplay(display: Display) {
  const isDefault = (Object.keys(displayDefaults) as (keyof Display)[]).every((key) => display[key] === displayDefaults[key]);
  try {
    if (isDefault) window.localStorage.removeItem(storageKey);
    else window.localStorage.setItem(storageKey, JSON.stringify(display));
  } catch {
    // see readDisplay
  }
}

/** Runs in <head> before the first paint, so a saved theme or text size never flashes in late. Same rules as above. */
export const displayBoot = `try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)})),r=document.documentElement;if(s){${[
  `if(${JSON.stringify(sizes.slice(1))}.includes(s.size))r.style.fontSize=s.size+"%"`,
  `if(${JSON.stringify(themes.slice(1))}.includes(s.theme))r.dataset.theme=s.theme`,
  `if(${JSON.stringify(motions.slice(1))}.includes(s.motion))r.dataset.motion=s.motion`,
  `if(${JSON.stringify(contrasts.slice(1))}.includes(s.contrast))r.dataset.contrast=s.contrast`,
  `if(${JSON.stringify(spacings.slice(1))}.includes(s.spacing))r.dataset.spacing=s.spacing`,
  `if(${JSON.stringify(speeches.slice(1))}.includes(s.speech))r.dataset.speech=s.speech`,
].join(";")}}}catch(e){}`;
