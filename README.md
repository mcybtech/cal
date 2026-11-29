# MCybTech CAL — Cybersecurity Assessment Ledger

**MCybTech CAL** is an offline desktop application for conducting structured cybersecurity assessments. It provides a workspace to document findings, manage tools, track projects, and generate reports — entirely on your local machine with no data ever leaving your device.

---

## Features

- **Project Workspace** — Create and manage multiple cybersecurity assessment projects
- **Tool Library** — Maintain a curated library of tools, commands, issues, and fixes
- **Reports** — Generate and export structured assessment reports
- **Encrypted Storage** — All data is encrypted at rest using ChaCha20 (256-bit)
- **Auto-Lock on Exit** — Session ends automatically when the application is closed
- **Dark / Light Mode** — Full theme support
- **Offline First** — No internet connection required, no telemetry, no cloud sync

---

## Download

Go to the [Releases](https://github.com/mcybtech/cal/releases) page to download the latest version.

| Platform | File | Notes |
|----------|------|-------|
| Windows 10/11 (64-bit) | `MCybTech.CAL.Setup.1.0.0.exe` | NSIS installer |
| Linux (x64) | `mcybtech-cal-1.0.0.tar.gz` | Portable archive |

---

## Installation

### Windows

1. Download `MCybTech.CAL.Setup.1.0.0.exe` from the [Releases](https://github.com/mcybtech/cal/releases) page
2. Run the installer
3. If Windows SmartScreen appears, click **More info** → **Run anyway**
   > This prompt appears because the application is not code-signed. The application is safe to run.
4. Follow the on-screen installation steps
5. Launch **MCybTech CAL** from the Start Menu or Desktop shortcut

### Linux

1. Download `mcybtech-cal-1.0.0.tar.gz` from the [Releases](https://github.com/mcybtech/cal/releases) page
2. Extract the archive:
   ```bash
   tar -xzf mcybtech-cal-1.0.0.tar.gz
   ```
3. Navigate into the extracted folder:
   ```bash
   cd mcybtech-cal-1.0.0
   ```
4. Make the binary executable (if needed):
   ```bash
   chmod +x mcybtech-cal
   ```
5. Run the application:
   ```bash
   ./mcybtech-cal
   ```

---

## Build from Source

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- [npm](https://www.npmjs.com/) (included with Node.js)

### Steps

```bash
# Clone the repository
git clone <repository-url>
cd cal

# Install dependencies
npm install

# Run in development mode
npm run app

# Build production release (Windows)
npm run dist:win

# Build production release (Linux)
npm run dist:linux

# Build both platforms
npm run dist:all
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
| Encryption | ChaCha20 (custom implementation, RFC 8439) |

---

## Security

- All user data is stored locally in your system's application data directory
- Data is encrypted at rest using a ChaCha20 cipher with a per-device vault key
- Session tokens are stored in `sessionStorage` and are cleared automatically on application exit
- The application makes no outbound network requests at runtime
- No analytics, no crash reporting, no telemetry of any kind

---

## License

This project is licensed under the [MIT License](LICENSE).

---

## Author

**MCybTech**
