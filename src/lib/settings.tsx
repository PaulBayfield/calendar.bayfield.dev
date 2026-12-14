// Device preferences, kept in localStorage: the shared ones (theme, language, layout) from
// @paulbayfield/ui, plus Calendar's own.

import { useEffect } from "react";
import { createSettings, type BaseSettings } from "@paulbayfield/ui";
import { strings, type StringKey } from "./i18n";
import { calendarFormats } from "./formats";
import { isTauri } from "./auth";

export type { Theme } from "@paulbayfield/ui";

export interface Settings extends BaseSettings {
  weekStartsOn: 0 | 1;
  timeFormat: "auto" | "24h" | "12h";
  defaultDuration: number;
  defaultCalendarId?: string;
  /** Base URL of the scheduling server; empty on the web build means "same origin". */
  serverUrl: string;
  days: number;
  /** Day count used on phone-sized screens. */
  mobileDays: number;
  eventDetails: "popover" | "panel";
  /** Blur event titles and calendar names, keeping only the colours visible. */
  privacy: boolean;
  /** Calendars toggled away from Google's default visibility. */
  toggledCalendars: string[];
  /** Calendar ids in the user's chosen order; unlisted calendars follow in Google's order. */
  calendarOrder: string[];
  /** System notifications for events' popup reminders. */
  notifications: boolean;
  /** Desktop: the close button hides the window to the tray instead of quitting. */
  closeToTray: boolean;
  /** Weather icon next to each day, from the scheduling server. */
  weather: boolean;
  /** City whose weather is shown; empty means the first one the server knows. */
  weatherCity: string;
  /** A new version the user chose not to be told about again. */
  skippedUpdate: string;
  /** Done tasks leave the board after this many days in the done column; 0 keeps them. */
  hideDoneAfter: number;
}

const store = createSettings<Settings, StringKey, ReturnType<typeof calendarFormats>>({
  app: "calendar",
  defaults: {
    weekStartsOn: 1,
    timeFormat: "auto",
    defaultDuration: 30,
    serverUrl: isTauri ? (import.meta.env.VITE_API_URL ?? "") : "",
    days: 7,
    mobileDays: 3,
    eventDetails: "popover",
    privacy: false,
    toggledCalendars: [],
    calendarOrder: [],
    notifications: true,
    closeToTray: true,
    skippedUpdate: "",
    hideDoneAfter: 7,
    weather: false,
    weatherCity: "",
  },
  strings,
  formats: calendarFormats,
  // A custom theme's colours, for the weekend columns' shade.
  themeVars: (custom): Record<string, string> => (custom.colors.bg || custom.colors.text ? { "--bg-weekend": "color-mix(in srgb, var(--bg) 97%, var(--text))" } : {}),
});

export const SettingsProvider = store.SettingsProvider;
export const useSettings = store.useSettings;

/** Privacy mode blurs titles and names everywhere (the stylesheet reads the attribute). */
export function usePrivacyAttribute(on: boolean) {
  useEffect(() => {
    document.documentElement.toggleAttribute("data-privacy", on);
  }, [on]);
}
