import { ShortcutList, type AppShortcut } from "@paulbayfield/ui";
import { useSettings } from "../lib/settings";
import type { AnyKey as StringKey } from "../lib/i18n";
import { PanelHeader } from "./PanelHeader";

/** Calendar's own keys (the shell lists search, the sidebar, the panel, settings and Esc around them). */
const SHORTCUTS: [keys: string[], label: StringKey][] = [
  [["T"], "scToday"],
  [["J", "K"], "scNav"],
  [["⇧", "Scroll"], "scScroll"],
  [["1–9", "0"], "scDays"],
  [["W"], "scWeek"],
  [["C"], "scNew"],
  [["Ctrl", "Clic"], "scMultiSelect"],
  [["Ctrl", "Z", "Y"], "scUndo"],
  [["Ctrl", "X", "C", "V"], "scClipboard"],
  [["Ctrl", "D"], "scDuplicate"],
  [["H"], "scPrivacy"],
];

export function useCalendarShortcuts(): AppShortcut[] {
  const { t } = useSettings();
  return SHORTCUTS.map(([keys, label]) => ({ keys, label: t(label) }));
}

export function Shortcuts({ onClose }: { onClose: () => void }) {
  const { t } = useSettings();
  return (
    <>
      <PanelHeader label={t("shortcuts")} onClose={onClose} />
      <div className="panel-body">
        <ShortcutList shortcuts={useCalendarShortcuts()} />
      </div>
    </>
  );
}
