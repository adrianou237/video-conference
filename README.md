# Aurora Meet — Windows Desktop Video Conferencing Application

A premium, dark-themed desktop video conferencing app for Windows 10/11, built with
**React 18 + TypeScript + Electron + Vite + Tailwind CSS + shadcn/ui + Radix UI + Framer Motion + WebRTC**.

Two computers on the same LAN can share live video, audio, text chat, and screen sharing —
with **no signaling server, no accounts, and no cloud**. Connection setup is done by copying
and pasting a short connection code between the two computers.

---

## 1. Project structure

```
video-conference/
├── electron/
│   ├── main.cts          # Electron main process (window, permissions, IPC, tray)
│   ├── preload.cts       # Secure bridge exposing window controls to the renderer
│   └── tsconfig.json     # Compiles the two files above to dist-electron/*.cjs
├── src/
│   ├── components/
│   │   ├── ui/           # shadcn/ui primitives (button, dialog, tabs, select, toast…)
│   │   ├── TitleBar.tsx
│   │   ├── VideoStage.tsx
│   │   ├── LocalVideoPiP.tsx
│   │   ├── ControlBar.tsx
│   │   ├── ChatPanel.tsx
│   │   ├── ConnectPanel.tsx
│   │   ├── ConnectionBadge.tsx
│   │   ├── DeviceSelect.tsx
│   │   ├── MicLevelMeter.tsx
│   │   └── SettingsDialog.tsx
│   ├── pages/
│   │   ├── Home.tsx       # Device preview + entry point
│   │   ├── Connect.tsx    # Manual SDP/ICE exchange (Start a call / Join a call)
│   │   └── Call.tsx       # Main in-call screen (video + chat + controls)
│   ├── hooks/
│   │   ├── useMediaDevices.ts
│   │   ├── useWebRTC.ts
│   │   └── useToast.tsx
│   ├── services/
│   │   ├── webrtcService.ts   # RTCPeerConnection wrapper, manual signaling, data channel
│   │   └── mediaService.ts    # getUserMedia / getDisplayMedia / enumerateDevices
│   ├── types/
│   ├── utils/
│   ├── lib/utils.ts       # cn() className helper
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

---

## 2. Requirements

- **Node.js 18+** and npm
- **Windows 10/11** to run the packaged app (development also works on macOS/Linux via `npm run dev`)
- Two computers on the **same LAN / Wi-Fi network** to test a real call

---

## 3. Setup & run (development)

```bash
# 1. Install dependencies
npm install

# 2. Run the renderer (Vite) and Electron together
npm run electron:dev
```

`npm run electron:dev` starts the Vite dev server, waits for it to be ready, compiles the
Electron main/preload files, then launches the Electron window pointed at the dev server —
so you get hot reload for the UI.

If you only want to see the UI in a normal browser tab (camera/mic work there too, useful for
quick iteration), you can instead run:

```bash
npm run dev
```

and open the printed `http://localhost:5173` URL. Screen sharing and the custom title bar
buttons require the Electron shell, since `getDisplayMedia`'s picker and window controls are
tied to it — the browser tab still gives you camera/mic/chat.

---

## 4. Building the Windows installer

```bash
npm run build
```

This runs `tsc -b && vite build` for the renderer, then `electron-builder`, which produces an
NSIS installer under `release/`. Add your own `.ico` file under `public/` and reference it from
`package.json`'s `build.win.icon` field if you'd like a custom app icon — none is bundled by
default.

---

## 5. How to test between two computers on the same LAN

Aurora Meet uses **manual WebRTC signaling**: instead of a WebSocket server, each side generates
a short connection code (a base64 string containing the SDP + gathered ICE candidates) and you
paste it into the other computer by any channel you like — email, chat, a USB stick, whatever's
convenient during a class demo.

**On Computer A (the caller):**
1. Launch the app, allow camera/microphone access, click **Continue**.
2. On the **Connect** screen, open the **Start a call** tab.
3. Click **Generate connection code**. Wait a moment while it gathers network info (ICE
   candidates) — the code appears in the text box once ready.
4. Click the copy icon and send that code to Computer B.

**On Computer B (the callee):**
1. Launch the app, allow camera/microphone access, click **Continue**.
2. On the **Connect** screen, open the **Join a call** tab.
3. Paste Computer A's code into the box and click **Generate answer code**.
4. Once the answer code appears, copy it and send it back to Computer A.
5. Click **"I've sent it — go to call"** to enter the call screen.

**Back on Computer A:**
1. Paste Computer B's answer code into the **Step 2** box under **Start a call**.
2. Click **Connect**.

Both sides should now show **Connected** in the top-left status badge, with live video/audio
and a working chat panel. If it fails, confirm both machines are actually on the same
network/subnet (some public/guest Wi-Fi networks isolate clients from each other) and that
Windows Firewall isn't blocking the app.

---

## 6. Notes on the Electron shell

- The window is **frameless** with a custom title bar (`src/components/TitleBar.tsx`) that
  talks to the main process over a minimal, explicit IPC surface defined in
  `electron/preload.cts` — `contextIsolation` is on, `nodeIntegration` is off, and `sandbox` is
  on, so the renderer never gets raw Node/Electron access.
- Camera, microphone and screen-share permission prompts are handled by
  `session.setPermissionRequestHandler` / `setDisplayMediaRequestHandler` in
  `electron/main.cts`, which defers to Electron's native OS-level picker for `getDisplayMedia`.
- A tray icon is created if possible; it's wrapped in a try/catch so a missing icon file never
  crashes startup (see "Building the Windows installer" above for adding your own).

---

## 7. Polishing tips / ideas for going further

- **Custom app icon**: drop a `.ico` (Windows) into `public/` and wire it into
  `package.json → build.win.icon` and the `BrowserWindow` constructor's `icon` option.
- **TURN server**: if you ever need this to work across two different networks (not just the
  same LAN), add a TURN server's credentials to the `ICE_SERVERS` array in
  `src/services/webrtcService.ts`.
- **Persisted chat history**: the chat is in-memory only (cleared when a call ends) — you could
  write messages to a local file via a new, explicit IPC channel if you want transcripts saved.
- **Virtual backgrounds**: `src/services/webrtcService.ts`'s `attachLocalStream` is the natural
  place to insert a canvas-based segmentation filter before the track is added to the peer
  connection.
- **Multiple monitors**: `getDisplayMedia`'s native picker already lets the user choose which
  screen/window to share — no extra code needed, but you could add a custom picker using
  `desktopCapturer` in the main process for more control over thumbnails.
- **Automated reconnect**: `useWebRTC`'s `onStatusChange` callback is a good hook point for
  detecting `"disconnected"`/`"failed"` and prompting the user to re-run the Connect flow.
