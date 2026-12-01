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

Once testing is complete, export everything directly into a structured PDF report. All data is  stored strictly on your local machine with no internet connection required.

---

## Screenshots

> Screenshots taken from a live demo session using sample lab data. No real-world targets or company data are shown. Click any image to view full size.

<table>
  <tr>
    <td width="50%" valign="top" align="center">
      <a href="#screenshots"><img src="https://img.shields.io/badge/01-Login%20Screen-0284c7.svg" alt="01 - Login Screen" /></a><br/><br/>
      <img src="screenshots/06-login-screen.jpg" width="100%" alt="Login Screen" /><br/>
      <sub><em>Sign-in screen shown on first launch. Set a local User ID and password (the image shown here is after sign-up) — stored offline only.</em></sub>
    </td>
    <td width="50%" valign="top" align="center">
      <a href="#screenshots"><img src="https://img.shields.io/badge/02-Dashboard-2ea44f.svg" alt="02 - Dashboard" /></a><br/><br/>
      <img src="screenshots/01-dashboard-overview.jpg" width="100%" alt="Dashboard Overview" /><br/>
      <sub><em>Dashboard showing active project count, total execution steps logged, findings, and all assessment projects at a glance.</em></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" align="center">
      <a href="#screenshots"><img src="https://img.shields.io/badge/03-Project%20Entry-2563eb.svg" alt="03 - Project Entry" /></a><br/><br/>
      <img src="screenshots/02-project-entry-form.jpg" width="100%" alt="Project Entry Form" /><br/>
      <sub><em>New assessment form — define project name, target IP/subnet, platform, assessment type, scope, and engagement objectives.</em></sub>
    </td>
    <td width="50%" valign="top" align="center">
      <a href="#screenshots"><img src="https://img.shields.io/badge/04-Pentest%20Workspace%20(Steps)-0891b2.svg" alt="04 - Pentest Workspace (Steps)" /></a><br/><br/>
      <img src="screenshots/03-pentest-workspace-steps.jpg" width="100%" alt="Pentest Workspace" /><br/>
      <sub><em>Step-by-step execution ledger. Each SID entry records the tool name, target, exact command, and outcome.</em></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" align="center">
      <a href="#screenshots"><img src="https://img.shields.io/badge/05-Reports%20%26%20History-orange.svg" alt="05 - Reports &amp; History" /></a><br/><br/>
      <img src="screenshots/04-reports-and-history.jpg" width="100%" alt="Reports and History" /><br/>
      <sub><em>All projects listed with status. Open any project to view or edit the PDF report, or export a full JSON backup.</em></sub>
    </td>
    <td width="50%" valign="top" align="center">
      <a href="#screenshots"><img src="https://img.shields.io/badge/06-Settings%20%26%20Profile-7c3aed.svg" alt="06 - Settings &amp; Profile" /></a><br/><br/>
      <img src="screenshots/05-settings-profile.jpg" width="100%" alt="Settings Profile" /><br/>
      <sub><em>Account settings — configure display name, professional role tag, credentials, and appearance preferences.</em></sub>
    </td>
  </tr>
</table>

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
| `mcybtech-cal_1.0.0_amd64.deb` | `712973ad93c6d27950d3dccacef75c9c74b47cd3aab32c99f6b4fa6468df70e3` |

**Verification Commands:**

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
