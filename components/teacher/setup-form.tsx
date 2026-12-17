"use client";

// The teacher's link maker (PRD 5.8, 7.4). The link is rebuilt on every change and holds the whole setup after "#",
// so nothing is sent anywhere. It never carries a dial level. The QR code is drawn in the page.
import { useEffect, useRef, useState, type ReactNode } from "react";
import alarmData from "@/data/alarms.json";
import planData from "@/data/plan.json";
import { useT } from "@/components/kit/providers";
import { localToday } from "@/components/site/site-state";
import { Button } from "@/components/ui/button";
import { wrap } from "@/components/drill/steps";
import { field } from "@/components/plan/plan-form";
import { QrCode } from "@/components/teacher/qr-code";
import { encodeSetup, type Setup } from "@/lib/drill/link.ts";
import { createBrowserPlayer } from "@/lib/drill-browser";
import { defaultAlarm, soundConfig, soundOf } from "@/lib/drill-data";

const rules = planData.setup;

function Field({ label, note, max, children }: { label: string; note?: string; max?: number; children: ReactNode }) {
  const { t } = useT();
  return (
    <label className="mt-5 block max-w-full">
      <span className="block font-semibold">{label}</span>
      {note || max ? <span className="block text-sm text-muted-foreground">{note ?? t("plan.chars", { n: max! })}</span> : null}
      <span className="mt-1 block">{children}</span>
    </label>
  );
}

/** Listen: the chosen alarm at the Quiet level, through the same sound chain and limits as the drill. */
function useListen() {
  const player = useRef<ReturnType<typeof createBrowserPlayer> | null>(null);
  const timer = useRef(0);
  const [on, setOn] = useState(false);
  const stop = () => {
    window.clearTimeout(timer.current);
    player.current?.stop();
    setOn(false);
  };
  const play = (choice: string) => {
    player.current ??= createBrowserPlayer(() => setOn(false));
    player.current.unlock();
    void player.current.play({ sound: soundOf(choice), level: soundConfig.previewLevel, crowd: 0, fadeIn: soundConfig.ramp });
    setOn(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(stop, rules.previewS * 1000);
  };
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      player.current?.close();
    },
    [],
  );
  return { on, play, stop };
}

export function SetupForm() {
  const { t } = useT();
  const [setup, setSetup] = useState<Setup>({ alarm: defaultAlarm });
  const [origin, setOrigin] = useState("");
  const [today, setToday] = useState("");
  const [status, setStatus] = useState("");
  const listen = useListen();
  useEffect(() => {
    setOrigin(window.location.origin);
    setToday(localToday());
  }, []);
  const set = <K extends keyof Setup>(key: K, value: Setup[K]) => {
    setSetup((s) => ({ ...s, [key]: value || undefined }));
    setStatus("");
  };

  const link = origin ? `${origin}/#${encodeSetup(setup, rules)}` : "";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus(t("teacher.copied"));
    } catch {
      setStatus(t("teacher.copyFailed"));
    }
  };

  return (
    <div className="mt-6 wide:grid wide:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] wide:items-start wide:gap-12">
      <div className="max-w-line">
        <div className="space-y-2 rounded-lg border-2 border-input bg-surface px-4 py-3">
          <p className="font-semibold" data-testid="teacher-privacy">{t("teacher.privacy")}</p>
          <p>{t("teacher.warning")}</p>
        </div>
        <form aria-label={t("teacher.formLabel")} onSubmit={(e) => e.preventDefault()} data-testid="setup-form">
          <Field label={t("alarm.label")}>
            <span className="flex flex-wrap items-center gap-3">
              <select value={setup.alarm} onChange={(e) => { set("alarm", e.target.value); listen.stop(); }} className={`${field} w-auto max-w-full`} data-testid="setup-alarm">
                {alarmData.choices.map((choice) => (
                  <option key={choice.id} value={choice.id}>{t(`alarm.choices.${choice.id}`)}</option>
                ))}
              </select>
            </span>
          </Field>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Button type="button" variant="outline" className={`${wrap} min-h-touch`} aria-pressed={listen.on} onClick={() => (listen.on ? listen.stop() : listen.play(setup.alarm ?? defaultAlarm))}>
              {t(listen.on ? "teacher.stopListen" : "teacher.listen")}
            </Button>
            <span className="text-sm text-muted-foreground">{t("teacher.listenNote")}</span>
          </div>
          <Field label={t("teacher.meetAt")} max={rules.meetAtMax}>
            <input type="text" value={setup.meetAt ?? ""} maxLength={rules.meetAtMax} onChange={(e) => set("meetAt", e.target.value)} className={field} data-testid="setup-meet-at" />
          </Field>
          <Field label={t("teacher.leader")} max={rules.leaderMax}>
            <input type="text" value={setup.leader ?? ""} maxLength={rules.leaderMax} onChange={(e) => set("leader", e.target.value)} className={field} data-testid="setup-leader" />
          </Field>
          <Field label={t("teacher.minutes")}>
            <select value={setup.minutes ?? ""} onChange={(e) => set("minutes", Number(e.target.value) || undefined)} className={`${field} w-auto max-w-full`} data-testid="setup-minutes">
              <option value="">{t("teacher.notSet")}</option>
              {rules.minutes.map((n) => (
                <option key={n} value={n}>{t("teacher.minutesValue", { n })}</option>
              ))}
            </select>
          </Field>
          <div className="flex flex-wrap gap-x-4">
            <Field label={t("teacher.date")} note={t("teacher.dateNote")}>
              <input type="date" value={setup.date ?? ""} min={today || undefined} onChange={(e) => set("date", e.target.value)} className={`${field} w-auto max-w-full`} data-testid="setup-date" />
            </Field>
            <Field label={t("teacher.time")}>
              <select value={setup.time ?? ""} disabled={!setup.date} onChange={(e) => set("time", e.target.value)} className={`${field} w-auto max-w-full disabled:opacity-60`} data-testid="setup-time">
                <option value="">{t("teacher.notSet")}</option>
                {rules.times.map((time) => (
                  <option key={time} value={time}>{t(`teacher.${time}`)}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label={t("teacher.note")} max={rules.noteMax}>
            <textarea value={setup.note ?? ""} maxLength={rules.noteMax} rows={3} onChange={(e) => set("note", e.target.value)} className={field} data-testid="setup-note" />
          </Field>
        </form>
      </div>

      <section aria-labelledby="link-title" className="mt-10 rounded-xl border-2 border-input bg-surface p-5 sm:p-7 wide:sticky wide:top-4 wide:mt-0" data-testid="setup-result">
        <h2 id="link-title" className="text-3xl font-bold tracking-display">{t("teacher.result")}</h2>
        <label className="mt-3 block">
          <span className="sr-only">{t("teacher.linkLabel")}</span>
          <textarea readOnly value={link} rows={3} onFocus={(e) => e.currentTarget.select()} className={`${field} text-sm [overflow-wrap:anywhere]`} data-testid="setup-link" />
        </label>
        <div className="mt-3 flex flex-wrap gap-3">
          <Button type="button" size="lg" className={`${wrap} min-h-touch`} onClick={copy} disabled={!link}>{t("teacher.copy")}</Button>
          {link ? (
            <a href={link} className="inline-flex min-h-touch items-center font-semibold underline underline-offset-4">{t("teacher.open")}</a>
          ) : null}
        </div>
        <p role="status" className="mt-2 min-h-touch font-semibold" data-testid="setup-status">{status}</p>
        {link && link.length > rules.qrMax ? (
          <p className="mt-2" data-testid="qr-too-long">{t("teacher.tooLong")}</p>
        ) : link ? (
          <QrCode text={link} label={t("teacher.qr")} ecc={rules.qrEcc} margin={rules.qrMargin} />
        ) : null}
        <p className="mt-4 text-sm text-muted-foreground">{t("teacher.resultNote")}</p>
      </section>
    </div>
  );
}
