// Calendar's pages in the shared Settings dialog: Preferences (the shared page with Calendar's
// rows), notifications, the scheduling server, shortcuts and About (with the desktop installer).

import { useCallback, useEffect, useState } from "react";
import { PageHeader, PreferencesPage as SharedPreferencesPage, Row, ShortcutsPage, Switch, type SettingsGroup } from "@paulbayfield/ui";
import { useSettings, type Settings } from "../lib/settings";
import { calendarName, isWritable, type Calendar } from "../lib/google";
import { getConnectUrl, getServerStatus, serverBase, type ServerStatus } from "../lib/server";
import { isTauri } from "../lib/auth";
import { openExternal } from "../lib/open";
import { getAutostart, setAutostart } from "../lib/desktop";
import { notificationPermission, type NotificationPermission } from "../lib/reminders";
import { APP_VERSION, canInstallUpdates, installStatus, RELEASES_URL, useInstallUpdate, useUpdateCheck } from "../lib/updates";
import { useWeatherData } from "../lib/weather";
import { useCalendarShortcuts } from "./Shortcuts";
import { Bell, Globe, Info, Keyboard, Sliders } from "./icons";

export function useSettingsPages(calendars: Calendar[]): SettingsGroup[] {
  const { t } = useSettings();
  return [
    {
      label: t("settings"),
      items: [
        { id: "preferences", label: t("preferences"), icon: <Sliders />, render: () => <PreferencesPage calendars={calendars} /> },
        { id: "notifications", label: t(isTauri ? "notificationsDesktop" : "notifications"), icon: <Bell />, render: () => <NotificationsPage /> },
        { id: "server", label: t("serverShort"), icon: <Globe />, render: () => <ServerPage /> },
        { id: "shortcuts", label: t("shortcuts"), icon: <Keyboard />, render: () => <CalendarShortcutsPage /> },
        { id: "about", label: t("about"), icon: <Info />, render: () => <AboutPage /> },
      ],
    },
  ];
}

function CalendarShortcutsPage() {
  return <ShortcutsPage shortcuts={useCalendarShortcuts()} />;
}

function PreferencesPage({ calendars }: { calendars: Calendar[] }) {
  const { t, settings, update } = useSettings();

  const select = <K extends keyof Settings>(key: K, options: [Settings[K], string][]) => (
    <select
      value={String(settings[key])}
      onChange={(e) => update({ [key]: options.find(([v]) => String(v) === e.target.value)![0] } as Partial<Settings>)}
    >
      {options.map(([value, label]) => (
        <option key={String(value)} value={String(value)}>
          {label}
        </option>
      ))}
    </select>
  );

  return (
    <SharedPreferencesPage appName="Calendar">
      <section className="settings-rows">
        <Row label={t("weekStart")}>
          {select("weekStartsOn", [
            [1, t("monday")],
            [0, t("sunday")],
          ])}
        </Row>
        <Row label={t("timeFormat")}>
          {select("timeFormat", [
            ["auto", t("automatic")],
            ["24h", "24h"],
            ["12h", "12h"],
          ])}
        </Row>
      </section>
      <section className="settings-rows">
        <h3>{t("events")}</h3>
        <Row label={t("eventDetails")}>
          {select("eventDetails", [
            ["popover", t("popup")],
            ["panel", t("sidePanel")],
          ])}
        </Row>
        <Row label={t("defaultDuration")}>
          {select(
            "defaultDuration",
            [15, 30, 45, 60, 90].map((n) => [n, t("minutes", { n })]),
          )}
        </Row>
        <Row label={t("defaultCalendar")}>
          <select value={settings.defaultCalendarId ?? ""} onChange={(e) => update({ defaultCalendarId: e.target.value || undefined })}>
            <option value="">—</option>
            {calendars.filter(isWritable).map((c) => (
              <option key={c.id} value={c.id}>
                {calendarName(c)}
              </option>
            ))}
          </select>
        </Row>
      </section>
      <section className="settings-rows">
        <h3>{t("tasks")}</h3>
        <Row label={t("hideDoneAfter")} hint={t("hideDoneHint")}>
          {select("hideDoneAfter", [
            [0, t("never")],
            [1, t("oneDay")],
            ...[3, 7, 30].map((n) => [n, t("days", { n })] as [number, string]),
          ])}
        </Row>
      </section>
      <WeatherSection />
    </SharedPreferencesPage>
  );
}

function WeatherSection() {
  const { t, settings, update } = useSettings();
  const { data, error } = useWeatherData(settings.weather);
  const base = serverBase(settings.serverUrl);
  const cities = data?.cities ?? [];
  const missing = data && settings.weatherCity && data.city.toLowerCase() !== settings.weatherCity.toLowerCase();

  return (
    <section className="settings-rows">
      <h3>{t("weather")}</h3>
      <Row label={t("showWeather")} hint={!base ? t("weatherServerNeeded") : (error ?? t("weatherHint"))}>
        <Switch checked={settings.weather} disabled={!base} onChange={(on) => update({ weather: on })} />
      </Row>
      <Row
        label={t("weatherCity")}
        hint={missing ? t("weatherCityMissing", { city: settings.weatherCity }) : undefined}
        disabled={!settings.weather || !data}
      >
        <select
          value={data?.city ?? ""}
          disabled={!settings.weather || cities.length === 0}
          onChange={(e) => update({ weatherCity: e.target.value })}
        >
          {cities.length === 0 && <option value="">{settings.weather && !error ? t("checking") : "—"}</option>}
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </Row>
    </section>
  );
}

function NotificationsPage() {
  const { t, settings, update } = useSettings();
  const [permission, setPermission] = useState<NotificationPermission>("granted");
  const [autostart, setAutostartState] = useState<boolean | null>(null);
  useEffect(() => {
    notificationPermission().then(setPermission, () => setPermission("denied"));
    if (isTauri) getAutostart().then(setAutostartState, () => setAutostartState(false));
  }, []);

  const toggleNotifications = async (on: boolean) => {
    // Browsers only show the permission prompt in response to a click like this one.
    if (on) setPermission(await notificationPermission(true).catch(() => "denied" as const));
    update({ notifications: on });
  };
  const toggleAutostart = async (on: boolean) => {
    setAutostartState(on);
    await setAutostart(on).catch(() => setAutostartState(!on));
  };

  const hint =
    settings.notifications && permission === "denied" ? t("notificationsBlocked") : undefined;

  return (
    <>
      <PageHeader title={isTauri ? t("notificationsDesktop") : t("notifications")} />
      <section className="settings-rows">
        <Row label={t("notifyBefore")} hint={hint}>
          {settings.notifications && permission === "default" && (
            <button className="text-button" onClick={() => toggleNotifications(true)}>
              {t("allowNotifications")}
            </button>
          )}
          <Switch checked={settings.notifications} onChange={(on) => void toggleNotifications(on)} />
        </Row>
      </section>
      {isTauri && (
        <section className="settings-rows">
          <h3>{t("desktop")}</h3>
          <Row label={t("launchAtStartup")}>
            <Switch checked={!!autostart} disabled={autostart === null} onChange={(on) => void toggleAutostart(on)} />
          </Row>
          <Row label={t("closeToTray")}>
            <Switch checked={settings.closeToTray} onChange={(on) => update({ closeToTray: on })} />
          </Row>
        </section>
      )}
    </>
  );
}

function ServerPage() {
  const { t, settings, update } = useSettings();
  const [url, setUrl] = useState(settings.serverUrl);
  const [status, setStatus] = useState<ServerStatus | "checking" | { error: string } | null>(null);
  const base = serverBase(settings.serverUrl);

  const check = useCallback(() => {
    if (!base) return setStatus(null);
    setStatus("checking");
    getServerStatus(base).then(setStatus, (e: Error) => setStatus({ error: e.message }));
  }, [base]);
  useEffect(check, [check]);

  // Re-check when coming back from the Google consent tab.
  useEffect(() => {
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [check]);

  const connect = async () => {
    try {
      openExternal((await getConnectUrl(base)).url);
    } catch (e) {
      setStatus({ error: (e as Error).message });
    }
  };

  const connected = !!(status && typeof status === "object" && "connected" in status && status.connected);

  return (
    <>
      <PageHeader title={t("server")} hint={t("serverHint")} />
      <section className="settings-rows">
        <Row label={t("serverUrl")}>
          <input
            type="url"
            className="server-url"
            placeholder={isTauri ? "https://calendar.bayfield.dev" : location.origin}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={() => url !== settings.serverUrl && update({ serverUrl: url.trim() })}
          />
        </Row>
        <Row
          label={t("googleAccount")}
          hint={
            status === "checking"
              ? t("checking")
              : status && "error" in status
                ? status.error
                : connected
                  ? t("connectedAs", { email: (status as ServerStatus).email ?? "" })
                  : base
                    ? t("notConnected")
                    : t("serverNotConfigured")
          }
        >
          {base && status !== "checking" && !connected && (
            <button className="text-button" onClick={connect}>
              {t("connectGoogle")}
            </button>
          )}
        </Row>
      </section>
    </>
  );
}

/** The app's version, and a way to look for a newer one. */
function AboutPage() {
  const { t, settings, update } = useSettings();
  const { state, check } = useUpdateCheck(false);
  const release = state.status === "available" ? state.release : null;
  const installer = useInstallUpdate();
  useEffect(() => {
    void check();
  }, [check]);

  const status =
    state.status === "checking" || state.status === "idle"
      ? t("checkingUpdates")
      : state.status === "upToDate"
        ? t("upToDate")
        : state.status === "error"
          ? t("updateCheckFailed")
          : (installStatus(t, installer.state) ?? t("updateAvailable", { version: release?.version ?? "" }));

  return (
    <>
      <PageHeader title={t("about")} />
      <section className="settings-rows">
        <Row label={t("appName")} hint={isTauri ? t("aboutDesktop") : t("aboutWeb")}>
          <span className="version-tag">{t("versionLabel", { version: APP_VERSION })}</span>
        </Row>
        <Row label={t("updates")} hint={status}>
          {release ? (
            <>
              <button className="text-button" onClick={() => openExternal(release.url)}>
                {t("whatsNew")}
              </button>
              {canInstallUpdates && installer.state.status !== "error" ? (
                <button
                  className="primary-button"
                  disabled={installer.state.status !== "idle"}
                  onClick={() => {
                    if (settings.skippedUpdate === release.version) update({ skippedUpdate: "" });
                    void installer.install();
                  }}
                >
                  {t("installUpdate")}
                </button>
              ) : (
                <button
                  className="primary-button"
                  onClick={() => {
                    if (settings.skippedUpdate === release.version) update({ skippedUpdate: "" });
                    openExternal(release.installer ?? release.url);
                  }}
                >
                  {t("download")}
                </button>
              )}
            </>
          ) : (
            <button className="text-button" disabled={state.status === "checking"} onClick={() => void check()}>
              {t("checkForUpdates")}
            </button>
          )}
        </Row>
        <Row label={t("releaseNotes")}>
          <button className="text-button" onClick={() => openExternal(RELEASES_URL)}>
            {t("openInBrowser")}
          </button>
        </Row>
      </section>
    </>
  );
}
