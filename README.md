# MCybTech CAL — Cybersecurity Assessment Ledger

MCybTech CAL is an offline desktop tool for cybersecurity professionals and assessment teams to document findings, organize penetration testing tools and notes, and export assessment reports on local storage.

---

## Downloads

| Operating System | Recommended Download | Alternative |
| :--- | :--- | :--- |
| **🪟 Windows (10 / 11 64-bit)** | **[MCybTech.CAL.1.0.0.exe](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech.CAL.1.0.0.exe)** (Standalone Portable) | — |
| **🐧 Ubuntu, Kali Linux, Debian** | **[mcybtech-cal_1.0.0_amd64.deb](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal_1.0.0_amd64.deb)** (Native App Installer) | [MCybTech-CAL-1.0.0.AppImage](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech-CAL-1.0.0.AppImage) |
| **🐧 Other Linux (Fedora, Arch, etc.)** | **[MCybTech-CAL-1.0.0.AppImage](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech-CAL-1.0.0.AppImage)** (Universal) | [mcybtech-cal-1.0.0.tar.gz](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal-1.0.0.tar.gz) |

---

## How to Install & Run

### 🪟 Windows
1. Download **[MCybTech.CAL.Setup.1.0.0.exe](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech.CAL.Setup.1.0.0.exe)**.
2. Run the installer wizard to set up MCybTech CAL with Start Menu and Desktop shortcuts, plus clean uninstaller registration in Windows Settings.
3. *Note:* If Windows SmartScreen displays a warning, click **More info** → **Run anyway**.

---

### 🐧 Linux: Ubuntu, Kali, and Debian (Recommended: .deb)
Installs as a native desktop application with an icon in your Applications menu:

1. Download **[mcybtech-cal_1.0.0_amd64.deb](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal_1.0.0_amd64.deb)**.
2. Open terminal in your Downloads folder and install:
   \\\ash
   sudo apt install -y ./mcybtech-cal_1.0.0_amd64.deb
   \\\
3. Launch **MCybTech CAL** directly from your system Applications grid. You can close all terminals; the app runs independently.

---

### 🐧 Linux: Universal Portable (AppImage)
A single portable file that runs without system installation:

1. Download **[MCybTech-CAL-1.0.0.AppImage](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech-CAL-1.0.0.AppImage)**.
2. Make it executable and launch:
   \\\ash
   chmod +x MCybTech-CAL-1.0.0.AppImage
   ./MCybTech-CAL-1.0.0.AppImage --appimage-extract-and-run
   \\\
   > **Tip:** If running from terminal, add \& disown\ so closing the terminal does not close the app:
   > \\\ash
   > ./MCybTech-CAL-1.0.0.AppImage --appimage-extract-and-run & disown
   > \\\

---

## Build from Source

For developers who want to inspect the source code or build binaries locally:

\\\ash
# 1. Clone repository
git clone https://github.com/mcybtech/cal.git
cd cal

# 2. Install dependencies
npm install

# 3. Build production packages
npm run dist:win      # Builds portable Windows executable
npm run dist:linux    # Builds .deb, AppImage, and tar.gz for Linux
\\\

---

## Security & Storage

- **Offline operation:** Zero outbound network requests, telemetry, or third-party connections.
- **Local encryption:** Workspace data is encrypted on your local drive using ChaCha20 encryption.
- **Session safety:** Passwords and session states remain in protected memory and are cleared when closed.

---

## License

Distributed under the [MIT License](LICENSE). Copyright (c) 2026 MCybTech.

## Contact

Email: [mcybtech@gmail.com](mailto:mcybtech@gmail.com)