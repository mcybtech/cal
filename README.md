# MCybTech CAL — Cybersecurity Assessment Ledger

[![Release](https://img.shields.io/badge/Release-v1.0.0-2ea44f.svg)](https://github.com/mcybtech/cal/releases/tag/v1.0.0)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Terms of Use](https://img.shields.io/badge/Terms-User%20Agreement-orange.svg)](TERMS.md)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Linux-lightgrey.svg)](#downloads)

**MCybTech CAL** is an offline desktop manual entry ledger built for cyber trainees, students, and security practitioners.

During lab exercises, CTFs, and security assessments, trainees often struggle to remember the steps they took, the tool parameters they executed, and how they discovered vulnerabilities. MCybTech CAL provides a structured offline workspace to manually log every engagement step-by-step using sequential tracking IDs:
* **`PID` (Project IDs):** Initialize and track assessments with clear engagement scoping (`PID-001`, `PID-002`).
* **`SID` (Step IDs):** Record every execution step, tool used, target asset, and exact command syntax so you never lose your testing trail (`SID-001`, `SID-002`).
* **`FID` (Finding IDs):** Document observed vulnerabilities with severity ratings and remediation notes (`FID-001`, `FID-002`).
* **`EID` (Evidence IDs):** Store proof-of-concept terminal outputs and screenshots linked directly to steps or findings (`EID-001`, `EID-002`).
* **`TID` (Tool IDs):** Save custom penetration testing commands, flags, and syntax in a personal reference library (`TID-001`, `TID-002`).

Once testing is complete, export everything directly into a structured PDF report. All data is encrypted and stored strictly on your local machine with no internet connection required.

---

## Screenshots

> Screenshots taken from a live demo session using sample lab data. No real-world targets or company data are shown.

**Login Screen**
![Login Screen](screenshots/06-login-screen.jpg)
*Sign-in screen shown on first launch. Set a local User ID and password — stored offline only.*

**Dashboard**
![Dashboard Overview](screenshots/01-dashboard-overview.jpg)
*Dashboard showing active project count, total execution steps logged, findings, and all assessment projects at a glance.*

**Project Entry**
![Project Entry Form](screenshots/02-project-entry-form.jpg)
*New assessment form — define project name, target IP/subnet, platform, assessment type, scope, and engagement objectives.*

**Pentest Workspace (Steps)**
![Pentest Workspace](screenshots/03-pentest-workspace-steps.jpg)
*Step-by-step execution ledger. Each SID entry records the tool name, target, exact command, and outcome.*

**Reports & History**
![Reports and History](screenshots/04-reports-and-history.jpg)
*All projects listed with status. Open any project to view or edit the PDF report, or export a full JSON backup.*

**Settings & Profile**
![Settings Profile](screenshots/05-settings-profile.jpg)
*Account settings — configure display name, professional role tag, credentials, and appearance preferences.*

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

* **Project Engagement Scoping (PID):** Initialize and organize assessments by Project ID (`PID-001`, `PID-002`) to keep client or lab engagements separated.
* **Step-by-Step Execution Ledger (SID):** Log test steps with auto-assigned Step IDs (`SID-001`, `SID-002`), recording target assets, tool names, exact CLI syntax executed, and test outputs so trainees never forget their methodology.
* **Vulnerability Register (FID):** Document discovered weaknesses using structured Finding IDs (`FID-001`, `FID-002`) with severity ratings, affected components, and remediation steps.
* **Evidence Artifact Vault (EID):** Organize terminal proof-of-concepts, logs, and screenshots with unique Evidence IDs (`EID-001`, `EID-002`) linked directly to steps or findings.
* **Tool Catalog (TID):** A personal command reference library with Tool IDs (`TID-001`, `TID-002`) to store tools, flags, and syntax so trainees never forget how to run them.
* **PDF Report Generation:** Directly compile and export all documented project steps, findings, and evidence into a clean PDF assessment report.
* **Offline Local Storage:** All records, credentials, and notes remain strictly on your local computer with zero network dependencies or cloud sync.

---

## Terms of Use & Authorized Usage

MCybTech CAL is designed for educational documentation, lab exercises, CTFs, and authorized cybersecurity assessments. Users must only record work on systems where explicit permission has been granted.

By downloading or using MCybTech CAL, you agree to the [Terms of Use & User Agreement](TERMS.md).

---

## License

This project is licensed under the [MIT License](LICENSE) — see the LICENSE file for details.

Copyright (c) 2026 MCybTech.
