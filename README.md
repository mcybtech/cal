# MCybTech CAL — Cybersecurity Assessment Ledger

MCybTech CAL is an offline desktop tool for cybersecurity professionals and assessment teams. It allows you to document findings, organize penetration testing tools and notes, and export assessment reports on your local machine.

---

## Downloads

| Platform | File | Type | How to Run |
| :--- | :--- | :--- | :--- |
| **Windows (64-bit)** | [MCybTech.CAL.1.0.0.exe](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech.CAL.1.0.0.exe) | Portable (.exe) | Double-click to launch directly. No install needed. |
| **Linux (Debian / Ubuntu / Kali)** | [mcybtech-cal_1.0.0_amd64.deb](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal_1.0.0_amd64.deb) | Package (.deb) | Double-click to install or run \sudo apt install -y ./mcybtech-cal_1.0.0_amd64.deb\ |
| **Linux (Universal)** | [MCybTech-CAL-1.0.0.AppImage](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech-CAL-1.0.0.AppImage) | AppImage | Run \chmod +x MCybTech-CAL-1.0.0.AppImage\ then double-click to open. |
| **Linux (Archive)** | [mcybtech-cal-1.0.0.tar.gz](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal-1.0.0.tar.gz) | Archive (.tar.gz) | Extract and run \./mcybtech-cal\ |

---

## Installation & Running

### Windows
1. Download **MCybTech.CAL.1.0.0.exe**.
2. Double-click the file to open.
3. *Note:* If Windows SmartScreen displays a warning, click **More info** then **Run anyway**.

### Linux (.deb - Recommended for Kali & Ubuntu)
1. Download **mcybtech-cal_1.0.0_amd64.deb**.
2. Install via terminal:
   \\\ash
   sudo apt install -y ./mcybtech-cal_1.0.0_amd64.deb
   \\\
3. Open **MCybTech CAL** from your system applications menu.

### Linux (AppImage)
\\\ash
chmod +x MCybTech-CAL-1.0.0.AppImage
./MCybTech-CAL-1.0.0.AppImage
\\\

---

## Build from Source

\\\ash
# 1. Clone repository
git clone https://github.com/mcybtech/cal.git
cd cal

# 2. Install dependencies
npm install

# 3. Build for your OS
npm run dist:win      # Windows portable executable
npm run dist:linux    # Linux .deb, .AppImage, and .tar.gz
\\\

---

## Security & Storage

- **Offline operation:** The application does not send telemetry, analytics, or outbound network requests.
- **Local encryption:** Workspace data is encrypted on your local drive using ChaCha20 encryption.
- **Session safety:** Passwords and session states are kept in memory during use and cleared when closed.

---

## License

Distributed under the [MIT License](LICENSE). Copyright (c) 2026 MCybTech.

## Contact

Email: [mcybtech@gmail.com](mailto:mcybtech@gmail.com)