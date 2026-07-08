/**
 * Electron main process.
 *
 * Responsibilities:
 *  - Create the main application window (frameless, custom title bar).
 *  - Grant/deny permission requests for camera, microphone and screen share
 *    (getDisplayMedia) coming from the renderer.
 *  - Expose a minimal, safe IPC surface to the renderer via preload.ts
 *    (window controls only — no direct Node access is ever exposed).
 *  - Optionally show a tray icon for quick access.
 *
 * Security notes:
 *  - contextIsolation is ON, nodeIntegration is OFF, sandbox is ON.
 *  - Only the explicit channels defined in preload.ts are reachable from
 *    the renderer. Nothing else from Node/Electron is exposed.
 */
import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, session } from "electron";
import path from "node:path";

// NOTE: this file compiles to CommonJS (.cts -> .cjs), so __dirname is
// provided natively by Node — no import.meta trickery needed.
const isDev = !app.isPackaged;
const DEV_SERVER_URL = "http://localhost:5173";

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    show: false,
    backgroundColor: "#0A0C12",
    frame: false, // custom title bar is drawn in the renderer
    titleBarStyle: "hidden",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });

  // Forward maximize state so the renderer can flip its restore/maximize icon.
  mainWindow.on("maximize", () => mainWindow?.webContents.send("window:maximized", true));
  mainWindow.on("unmaximize", () => mainWindow?.webContents.send("window:maximized", false));

  if (isDev) {
    mainWindow.loadURL(DEV_SERVER_URL);
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

/**
 * Grant camera / microphone / screen-share permission requests automatically.
 * In a LAN class project there is no remote server to authenticate against,
 * so we trust the OS-level prompt the user already saw (Windows privacy
 * settings) and simply allow the specific media permissions the app needs.
 */
function configurePermissions() {
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowed = ["media", "display-capture", "notifications"];
    callback(allowed.includes(permission));
  });

  session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
    // Let the renderer's getDisplayMedia() call surface Electron's native
    // picker (Chromium's built-in screen/window picker) by returning nothing
    // here on modern Electron — desktopCapturer.getSources() is only needed
    // for a fully custom picker UI, which we don't need for this project.
    callback({});
  }, { useSystemPicker: true });
}

function createTray() {
  try {
    const icon = nativeImage.createEmpty();
    tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
    tray.setToolTip("Aurora Meet");
    const menu = Menu.buildFromTemplate([
      { label: "Show Aurora Meet", click: () => mainWindow?.show() },
      { type: "separator" },
      { label: "Quit", click: () => app.quit() },
    ]);
    tray.setContextMenu(menu);
  } catch {
    // Tray is optional — never let a missing icon crash the app.
  }
}

// ---- IPC: window controls exposed to the renderer via preload.cjs ----
ipcMain.on("window:minimize", () => mainWindow?.minimize());
ipcMain.on("window:maximize-toggle", () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on("window:close", () => mainWindow?.close());
ipcMain.handle("window:is-maximized", () => mainWindow?.isMaximized() ?? false);

app.whenReady().then(() => {
  configurePermissions();
  createWindow();
  createTray();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
