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

## Download

| Platform | Download | Notes |
|----------|----------|-------|
| 🪟 Windows 10/11 (64-bit) | [MCybTech.CAL.Setup.1.0.0.exe](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech.CAL.Setup.1.0.0.exe) | NSIS installer |
| 🐧 Linux (x64) | [mcybtech-cal-1.0.0.tar.gz](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal-1.0.0.tar.gz) | Portable archive |

Or browse all releases: [github.com/mcybtech/cal/releases](https://github.com/mcybtech/cal/releases)

---

## Installation

### 🪟 Windows

1. Download **[MCybTech.CAL.Setup.1.0.0.exe](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech.CAL.Setup.1.0.0.exe)**
2. Run the installer and follow the on-screen steps
3. If Windows SmartScreen appears, click **More info** → **Run anyway**
   > This prompt appears because the application does not have a paid code-signing certificate. The application is safe to run.
4. Launch **MCybTech CAL** from the Start Menu or Desktop shortcut

### 🐧 Linux

1. Download **[mcybtech-cal-1.0.0.tar.gz](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal-1.0.0.tar.gz)**
2. Open a terminal in your Downloads folder and run:
   ```bash
   tar -xzf mcybtech-cal-1.0.0.tar.gz
   cd mcybtech-cal-1.0.0
   ./mcybtech-cal
   ```
   > If you see a permission error on the first run, execute `chmod +x mcybtech-cal` and try again.

---

## Build from Source

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- npm (included with Node.js)

### Steps

```bash
# Clone the repository
git clone https://github.com/mcybtech/cal.git
cd cal

# Install dependencies
npm install

# Run in development mode
npm run app

# Build production release
npm run dist:win      # Windows
npm run dist:linux    # Linux
npm run dist:all      # Both platforms
```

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
