# MCybTech CAL — Cybersecurity Assessment Ledger

[![Release](https://img.shields.io/badge/Release-v1.0.0-2ea44f.svg)](https://github.com/mcybtech/cal/releases/tag/v1.0.0)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Linux-lightgrey.svg)](#downloads)

**MCybTech CAL** is an offline desktop application designed for security professionals and assessment teams. It provides a local workspace to document assessment findings, catalog penetration testing tools, manage assessment workflows, and generate reports. All data remains strictly on your local computer.

---

## Downloads

| Platform | File | Type | Details |
| :--- | :--- | :--- | :--- |
| **Windows (64-bit)** | **[MCybTech.CAL.Setup.1.0.0.exe](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech.CAL.Setup.1.0.0.exe)** | Setup Wizard | Installs application, Desktop icon, and Start Menu shortcut. |
| **Linux (Debian-based)** | **[mcybtech-cal_1.0.0_amd64.deb](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal_1.0.0_amd64.deb)** | Native Package | Installs application with icon in system Applications Menu. |
| **Linux (Standalone Archive)** | **[mcybtech-cal-1.0.0.tar.gz](https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal-1.0.0.tar.gz)** | Compressed Archive | Portable directory, runs directly without system installation. |

---

## Installation & How to Run

### Windows (Setup Wizard)
1. Download **[MCybTech.CAL.Setup.1.0.0.exe](https://github.com/mcybtech/cal/releases/download/v1.0.0/MCybTech.CAL.Setup.1.0.0.exe)**.
2. Run the installer and follow the setup wizard.
3. Once installed, launch **MCybTech CAL** from your Desktop shortcut or Start Menu.
   *(Note: If Windows SmartScreen displays an alert on first launch, click **More info** → **Run anyway**).*

---

### Linux: Debian / Ubuntu / Kali (.deb) — Recommended
Install using your terminal with these two commands:

**Step 1: Download the package**
```bash
wget https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal_1.0.0_amd64.deb
```

**Step 2: Install the package**
```bash
sudo apt install -y ./mcybtech-cal_1.0.0_amd64.deb
```
Once installed, open **MCybTech CAL** directly from your system's Application Menu.

---

### Linux: Standalone Archive (.tar.gz)
For systems where you prefer not to install into root directories:

**Step 1: Download and extract**
```bash
wget https://github.com/mcybtech/cal/releases/download/v1.0.0/mcybtech-cal-1.0.0.tar.gz
tar -xzf mcybtech-cal-1.0.0.tar.gz
cd mcybtech-cal-1.0.0
```

**Step 2: Make executable and launch**
```bash
chmod +x mcybtech-cal
./mcybtech-cal
```

> [!TIP]
> **Troubleshooting Note for .tar.gz:**  
> If running `./mcybtech-cal` gives a `Permission denied` error, grant execution permission by running:
> ```bash
> chmod +x mcybtech-cal
> ```

---

## File Integrity & Checksums (SHA-256)

You can verify the integrity of your downloaded files using SHA-256:

| File | SHA-256 Checksum |
| :--- | :--- |
| `MCybTech.CAL.Setup.1.0.0.exe` | `62bc0bbf63cb2f7eb9625dbfb3a665e0238a5ea6c5dc000d13735251293fa7f5` |
| `mcybtech-cal_1.0.0_amd64.deb` | `712973ad93c6d27950d3dccacef75c9c74b47cd3aab32c99f6b4fa6468df70e3` |
| `mcybtech-cal-1.0.0.tar.gz` | `ed691d5aba25c445e19e454243d33be51a5bdefa7207469ecd118a6b4982e964` |

**Verification Commands:**
* **Windows (PowerShell):**
  ```powershell
  Get-FileHash .\MCybTech.CAL.Setup.1.0.0.exe -Algorithm SHA256
  ```
* **Linux:**
  ```bash
  sha256sum mcybtech-cal_1.0.0_amd64.deb
  ```

---

## Core Features

* **Findings Ledger:** Track vulnerabilities, severity ratings, evidence, and remediation notes.
* **Tool Catalog:** Organize custom security commands and penetration testing tool references.
* **Assessment Reports:** Export structured assessment summaries directly to HTML and PDF formats.
* **Offline Local Storage:** Assessments and configuration data are stored strictly on your local machine.

---

## License

This project is licensed under the [MIT License](LICENSE) — see the LICENSE file for details.

Copyright (c) 2026 MCybTech.
