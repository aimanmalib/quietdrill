"use client";

// The Display panel in the header (PRD 5.10). A disclosure, not a modal: the page stays in view, so every choice can be
// judged at once. Esc, a press outside, or moving the keyboard focus on closes it.
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FocusEvent, type ReactNode } from "react";
import displayData from "@/data/display.json";
import { useT } from "@/components/kit/providers";
import { useSiteState } from "@/components/site/site-state";
import { Button } from "@/components/ui/button";
import { applyDisplay, displayDefaults, readDisplay, saveDisplay, type Display } from "@/lib/display";
import { LOCALE_COOKIE } from "@/lib/i18n";
import { useLocalVoice } from "@/components/drill/read-aloud";

function Choices<V extends string | number>({ legend, name, options, value, text, onPick }: { legend: string; name: string; options: V[]; value: V; text: (v: V) => string; onPick: (v: V) => void }) {
  return (
    <fieldset className="mt-5">
      <legend className="font-semibold">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="relative flex min-h-touch min-w-touch cursor-pointer items-center rounded-lg border-2 border-input px-4 py-1 font-semibold hover:bg-secondary has-checked:border-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input type="radio" name={name} checked={option === value} onChange={() => onPick(option)} className="sr-only" />
            {text(option)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function DisplayPanel({ icon }: { icon: ReactNode }) {
  const { t, locale } = useT();
  const router = useRouter();
  // With no voice on this device for the page language, there is nothing to turn on, so the choice is not shown.
  const voice = useLocalVoice(locale);
  const { setLastRun } = useSiteState();
  const [open, setOpen] = useState(false);
  const [display, setDisplay] = useState<Display>(displayDefaults);
  const [status, setStatus] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => setDisplay(readDisplay()), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onPress = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  // Focus that moves on to the page must not end up under the open panel.
  const onBlur = (e: FocusEvent) => e.relatedTarget && !root.current?.contains(e.relatedTarget) && setOpen(false);

  const change = (next: Display) => {
    setDisplay(next);
    applyDisplay(next, document.documentElement);
    saveDisplay(next);
    setStatus("");
  };
  const forget = () => {
    change(displayDefaults);
    setLastRun(null);
    document.cookie = `${LOCALE_COOKIE}=; path=/; max-age=0; samesite=lax`;
    router.refresh();
    setStatus("done");
  };

  return (
    <div ref={root} onBlur={onBlur}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen(!open);
          setStatus("");
        }}
        className="inline-flex min-h-touch min-w-touch items-center justify-center gap-2 rounded-lg font-semibold hover:bg-secondary sm:px-3"
      >
        {icon}
        <span className="max-sm:sr-only">{t("nav.display")}</span>
      </button>
      <div
        id={panelId}
        hidden={!open}
        role="group"
        aria-label={t("display.title")}
        className="absolute inset-x-5 top-full z-20 rounded-lg border-2 border-foreground bg-surface p-5 sm:left-auto sm:right-8 sm:w-full sm:max-w-form"
        data-testid="display-panel"
      >
        <p className="text-xl font-bold" aria-hidden="true">{t("display.title")}</p>
        <Choices legend={t("display.size.label")} name="display-size" options={displayData.sizes} value={display.size} text={(n) => t("display.size.value", { n })} onPick={(size) => change({ ...display, size })} />
        <Choices legend={t("display.theme.label")} name="display-theme" options={displayData.themes} value={display.theme} text={(id) => t(`display.theme.${id}`)} onPick={(theme) => change({ ...display, theme })} />
        <Choices legend={t("display.motion.label")} name="display-motion" options={displayData.motions} value={display.motion} text={(id) => t(`display.motion.${id}`)} onPick={(motion) => change({ ...display, motion })} />
        <Choices legend={t("display.contrast.label")} name="display-contrast" options={displayData.contrasts} value={display.contrast} text={(id) => t(`display.contrast.${id}`)} onPick={(contrast) => change({ ...display, contrast })} />
        <Choices legend={t("display.spacing.label")} name="display-spacing" options={displayData.spacings} value={display.spacing} text={(id) => t(`display.spacing.${id}`)} onPick={(spacing) => change({ ...display, spacing })} />
        {voice ? (
          <>
            <Choices legend={t("display.speech.label")} name="display-speech" options={displayData.speech} value={display.speech} text={(id) => t(`display.speech.${id}`)} onPick={(speech) => change({ ...display, speech })} />
            <p className="mt-2 text-muted-foreground" data-testid="speech-note">{t("display.speech.note")}</p>
          </>
        ) : null}
        <p className="mt-5 text-muted-foreground">{t("display.note")}</p>
        <Button type="button" variant="outline" className="mt-3 h-auto! min-h-touch max-w-full py-2 text-left whitespace-normal" onClick={forget}>
          {t("display.forget")}
        </Button>
        <p role="status" className="mt-2 font-semibold">{status ? t("display.forgotten") : ""}</p>
      </div>
    </div>
  );
}
