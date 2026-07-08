/**
 * Preload script — runs in an isolated context with access to a limited
 * set of Node/Electron APIs, and exposes ONLY the following safe surface
 * to the renderer via `window.electron`. The renderer never gets direct
 * access to ipcRenderer, fs, or any other Node module.
 */
import { contextBridge, ipcRenderer } from "electron";

const api = {
  minimize: () => ipcRenderer.send("window:minimize"),
  maximizeToggle: () => ipcRenderer.send("window:maximize-toggle"),
  close: () => ipcRenderer.send("window:close"),
  isMaximized: () => ipcRenderer.invoke("window:is-maximized") as Promise<boolean>,
  onMaximizedChange: (cb: (isMaximized: boolean) => void) => {
    const listener = (_: unknown, value: boolean) => cb(value);
    ipcRenderer.on("window:maximized", listener);
    return () => ipcRenderer.removeListener("window:maximized", listener);
  },
  platform: process.platform,
};

contextBridge.exposeInMainWorld("electron", api);

export type ElectronAPI = typeof api;
