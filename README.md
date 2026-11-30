# MCybTech CAL — Cybersecurity Assessment Ledger

**MCybTech CAL** is an enterprise-grade offline desktop application designed for security professionals and assessment teams. It provides a secure, structured workspace to document assessment findings, catalog penetration testing tools, manage compliance workflows, and produce audit-ready reports without data ever leaving your system.

---

## 🚀 Instant Download (Ready-to-Run)

No build tools, Node.js, or terminal setup required. Simply download and run:

| Platform | Download | Package Format | Installation / Run Method |
| :--- | :--- | :--- | :--- |
| **🪟 Windows (10 / 11 64-bit)** | **[MCybTech.CAL.1.0.0.exe](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech.CAL.1.0.0.exe)** | Standalone Portable | **Double-click to open immediately.** No installer required. |
| **🐧 Linux (Debian, Ubuntu, Kali)** | **[mcybtech-cal_1.0.0_amd64.deb](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal_1.0.0_amd64.deb)** | Native Debian Package | Double-click to install or `sudo dpkg -i <file>.deb` |
| **🐧 Linux (All Distributions)** | **[MCybTech-CAL-1.0.0.AppImage](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech-CAL-1.0.0.AppImage)** | Universal AppImage | `chmod +x` and double-click to run |
| **🐧 Linux (Portable Archive)** | **[mcybtech-cal-1.0.0.tar.gz](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal-1.0.0.tar.gz)** | Standalone Archive | Extract and run `./mcybtech-cal` |

---

## 🛠️ Quick Start Instructions

### 🪟 Windows Setup
1. Download **[MCybTech.CAL.1.0.0.exe](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech.CAL.1.0.0.exe)**.
2. Double-click the `.exe` to launch directly.
3. *Note:* If Windows SmartScreen or Smart App Control shows a confirmation prompt on the initial launch (due to absence of a commercial EV certificate), select **More info** → **Run anyway**.

### 🐧 Kali Linux & Ubuntu Setup (Recommended: `.deb`)
1. Download **[mcybtech-cal_1.0.0_amd64.deb](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal_1.0.0_amd64.deb)**.
2. Open terminal in your downloads folder and install:
   ```bash
   sudo dpkg -i mcybtech-cal_1.0.0_amd64.deb
   ```
3. MCybTech CAL will appear directly in your Application Menu under **Utilities / Cybersecurity**.

### 🐧 Alternative: AppImage (No Installation Needed)
```bash
chmod +x MCybTech-CAL-1.0.0.AppImage
./MCybTech-CAL-1.0.0.AppImage
```

---

## 💻 For Developers (Building from Source)

If you wish to inspect the codebase or build custom binaries locally:

```bash
# 1. Clone repository
git clone https://github.com/mcybtech/cal.git
cd cal

# 2. Install dependencies cleanly (no warnings or install script blocks)
npm install

# 3. Build for your current platform
npm run dist:win      # Builds standalone portable Windows executable
npm run dist:linux    # Builds .deb, AppImage, and tar.gz for Linux
```

---

## 🛡️ Enterprise Security & Privacy Architecture

- **True Air-Gap Security:** Zero outbound telemetry, network calls, or third-party analytic pings.
- **RFC 8439 ChaCha20 Cryptography:** All project assessments and sensitive ledger data are encrypted at rest with a 256-bit symmetric key and cryptographically secure random nonces.
- **Hardware Acceleration Adaptation:** Automatic environment detection that cleanly prevents VA-API/GPU rendering stalls across virtualization platforms (VMware, VirtualBox, WSL2, cloud workstations).
- **In-Memory Session Lifecycle:** User credentials and decrypted workspace states reside strictly in protected memory and are purged on exit.

---

## 📄 License & Support

- **License:** Licensed under the [MIT License](LICENSE).
- **Direct Inquiries & Security Disclosures:** [mcybtech@gmail.com](mailto:mcybtech@gmail.com)
