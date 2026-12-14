import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { registerPrefsDesktop, setLinkOpener } from "@paulbayfield/ui";
import "@paulbayfield/ui/styles.css";
import "./calendar.css";

// Desktop app: the shared preferences use its Tauri functions, and the shared pages' links open in
// the system browser.
if ("__TAURI_INTERNALS__" in window) {
  registerPrefsDesktop({ invoke, openUrl });
  setLinkOpener((url) => void openUrl(url));
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
