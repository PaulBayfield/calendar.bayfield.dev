import { useEffect, useRef, useState } from "react";
import { useSettings } from "../lib/settings";
import { ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, WinMaximize, WinMinimize, X } from "./icons";

export const MAX_DAYS = 14;

/** The calendar's part of the shell's toolbar: the day count, today and the arrows, privacy. */
export function CalendarActions(p: { days: number; maxDays: number; onDays: (n: number) => void; onToday: () => void; onPrev: () => void; onNext: () => void }) {
  const { t } = useSettings();
  return (
    <>
      <DaysMenu days={p.days} max={p.maxDays} onDays={p.onDays} />
      <button className="text-button" onClick={p.onToday} title={`${t("today")} (T)`}>
        {t("today")}
      </button>
      <div className="button-group">
        <button className="icon-button" aria-label={t("previous")} title={`${t("previous")} (K)`} onClick={p.onPrev}>
          <ChevronLeft />
        </button>
        <button className="icon-button" aria-label={t("next")} title={`${t("next")} (J)`} onClick={p.onNext}>
          <ChevronRight />
        </button>
      </div>
      <PrivacyToggle />
    </>
  );
}

export function PrivacyToggle() {
  const { t, settings, update } = useSettings();
  return (
    <button
      className={`icon-button${settings.privacy ? " active" : ""}`}
      title={`${t(settings.privacy ? "privacyOff" : "privacyOn")} (H)`}
      aria-pressed={settings.privacy}
      onClick={() => update({ privacy: !settings.privacy })}
    >
      {settings.privacy ? <EyeOff /> : <Eye />}
    </button>
  );
}

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && close();
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);
  return ref;
}

function DaysMenu({ days, max, onDays }: { days: number; max: number; onDays: (n: number) => void }) {
  const { t } = useSettings();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const label = (n: number) => (n === 1 ? t("oneDay") : t("days", { n }));

  return (
    <div className="menu-anchor" ref={ref}>
      <button className="text-button" onClick={() => setOpen(!open)}>
        {label(days)} <ChevronDown size={14} />
      </button>
      {open && (
        <div className="menu" role="menu">
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              role="menuitemradio"
              aria-checked={days === n}
              className={days === n ? "active" : ""}
              onClick={() => {
                onDays(n);
                setOpen(false);
              }}
            >
              <span>{n === 7 ? `${label(7)} · ${t("week")}` : label(n)}</span>
              <kbd>{n === 7 ? "W" : n === 1 ? "D" : n <= 9 ? n : n === 10 ? "0" : ""}</kbd>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function WindowControls() {
  const { t } = useSettings();
  const run = (action: "minimize" | "toggleMaximize" | "close") => async () => {
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    await getCurrentWindow()[action]();
  };
  return (
    <div className="window-controls">
      <button aria-label={t("minimize")} onClick={run("minimize")}>
        <WinMinimize size={14} />
      </button>
      <button aria-label={t("maximize")} onClick={run("toggleMaximize")}>
        <WinMaximize size={12} />
      </button>
      <button className="close" aria-label={t("close")} onClick={run("close")}>
        <X size={14} />
      </button>
    </div>
  );
}
