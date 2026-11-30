# MCybTech CAL — Cybersecurity Assessment Ledger

**MCybTech CAL** (Cybersecurity Assessment Ledger) is an offline desktop application for conducting structured cybersecurity assessments. It provides a workspace to document findings, manage tools, track projects, and generate reports — entirely on your local machine with no data ever leaving your device.

---

## Features

- **Project Workspace** — Create and manage multiple cybersecurity assessment projects
- **Tool Library** — Maintain a curated library of tools, commands, issues, and fixes
- **Reports** — Generate and export structured assessment reports
- **Encrypted Storage** — All data is encrypted at rest on your device
- **Auto-Lock on Exit** — Session ends automatically when the application is closed; password required on every launch
- **Dark / Light Mode** — Full theme support
- **Offline First** — No internet connection required, no telemetry, no cloud sync

---

## Download & Install

### 🪟 Windows

**Download:** [MCybTech.CAL.Setup.1.0.0.exe](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech.CAL.Setup.1.0.0.exe)

**Steps:**
1. Download the `.exe` installer above
2. Double-click the installer and follow the on-screen steps
3. If **Windows SmartScreen** appears → click **More info** → **Run anyway**
   > This prompt appears because the app does not have a paid code-signing certificate. The application is completely safe.
4. Launch **MCybTech CAL** from the Start Menu or Desktop shortcut

---

### 🐧 Linux

**Download:** [MCybTech-CAL-1.0.0.AppImage](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech-CAL-1.0.0.AppImage)

**Steps:**
1. Download the `.AppImage` file above
2. Open a terminal where you saved the file and run:
   ```bash
   chmod +x MCybTech-CAL-1.0.0.AppImage
   ./MCybTech-CAL-1.0.0.AppImage
   ```
3. The app will launch directly — no installation needed

> **Note:** If your file manager shows a security warning when opening a downloaded file, this is a standard Linux warning for any downloaded executable. The application is safe. Use the terminal commands above to run it.

> **Alternative (tar.gz):** If AppImage does not work on your distro, download [mcybtech-cal-1.0.0.tar.gz](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal-1.0.0.tar.gz), extract it, and run the `mcybtech-cal` binary inside.

---

## All Releases

Browse all downloads: [github.com/mcybtech/cal/releases](https://github.com/mcybtech/cal/releases)

| Platform | File | Type |
|----------|------|------|
| 🪟 Windows 10/11 (64-bit) | MCybTech.CAL.Setup.1.0.0.exe | Installer |
| 🐧 Linux (x64) | MCybTech-CAL-1.0.0.AppImage | Single-file app (recommended) |
| 🐧 Linux (x64) | mcybtech-cal-1.0.0.tar.gz | Portable archive |

---

## For Developers — Build from Source

> **Regular users do not need this section.** Use the download links above.
> Source code is available on GitHub for review and transparency.

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- npm (included with Node.js)

### Steps

**Important:** Run these commands from your home directory, not inside an existing project folder.

```bash
# 1. Go to home directory first
cd ~

# 2. Clone the repository
git clone https://github.com/mcybtech/cal.git
cd cal

# 3. Install dependencies
npm install

# 4. Approve esbuild (required for Vite builds on Linux)
npm install-scripts approve esbuild

# 5. Re-install to apply the approval
npm install
```

**Build for your platform:**

#### 🪟 Windows (run on Windows)
```bash
npm run dist:win
```
Output: `release/MCybTech CAL Setup 1.0.0.exe`

#### 🐧 Linux — AppImage (run on Linux)
```bash
npm run dist:linux:appimage
```
Output: `release/MCybTech-CAL-1.0.0.AppImage`

#### 🐧 Linux — tar.gz (run on Linux)
```bash
npm run dist:linux
```
Output: `release/mcybtech-cal-1.0.0.tar.gz`

> **Note:** `npm run app` is for active development only and requires the Vite dev server running in parallel. Do not use it to run the production app.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | [Electron](https://www.electronjs.org/) |
| UI | [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) |
| Styling | [Tailwind CSS](https://tailwindcss.com/) |
| Build | [Vite](https://vitejs.dev/) |
| Icons | [Lucide React](https://lucide.dev/) |
| Storage Encryption | ChaCha20 — RFC 8439 (256-bit key, random nonce per write) |

---

## Security

- All data is stored locally in your system's application data directory
- Data is encrypted at rest using ChaCha20 encryption (RFC 8439 standard, 256-bit key) — the same standard used in modern TLS and secure messaging protocols
- Session is stored in memory only and cleared automatically when the application exits
- The application makes zero outbound network requests at runtime
- No analytics, no crash reporting, no telemetry of any kind

---

## License

This project is licensed under the [MIT License](LICENSE).

---

## Contact

**MCybTech**
For questions, feedback, or issues: [mcybtech@gmail.com](mailto:mcybtech@gmail.com)
