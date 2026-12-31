import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./tv.css";
import App from "./App";
import { applyTvDocumentClass, isTvMode } from "./tvMode";

applyTvDocumentClass();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// 网页端离线支持：仅在生产构建且为 http(s) 页面时注册 Service Worker。
// Tauri 桌面端与移动端（iOS 的 tauri:// 与 Android 的 tauri.localhost）以及 Android TV 本地容器本身已经是完全离线的，
// 不需要注册；而且 Android 的 tauri.localhost 是 http 页面，必须显式排除。
const inTauri = "__TAURI_INTERNALS__" in window || "__TAURI__" in window;
if (import.meta.env.PROD && !inTauri && !isTvMode() && "serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then((reg) => {
        const notify = () => window.dispatchEvent(new CustomEvent("pwa-update-ready", { detail: reg }));
        if (reg.waiting) notify();
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              notify();
            }
          });
        });
      })
      .catch((err) => console.warn("离线缓存注册失败", err));
  });
}
