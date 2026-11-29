# MCybTech CAL — Cybersecurity Assessment Ledger

> **Author:** MCybTech &bull; **Version:** 1.0.0 &bull; **Platform:** Windows & Linux &bull; **Mode:** Offline Desktop Application

**MCybTech CAL (Cybersecurity Assessment Ledger)** is a standalone offline desktop application engineered for cybersecurity practitioners, penetration testers, red teamers, and lab students. It provides a structured, chronological ledger to record live testing steps, commands, raw terminal outputs, error workarounds, credentials, and evidence artifacts during authorized security assessments.

All data is stored locally on your computer using browser sandbox storage. The application runs as a local desktop utility without remote server dependencies.

---

## Key Features & Capabilities

- **Single-Operator Local Authentication**: Local operator access protected with local password hashing and progressive lockout timer protection.
- **Engagement Scoping & Boundaries (PID)**: Unique deterministic Project IDs (`PID-001`) with explicit in-scope asset lists, out-of-scope restrictions, target platforms, environments, and testing models (Black Box, Grey Box, White Box).
- **Technical Execution Ledger (SID)**: Real-time chronological procedure logging with Step IDs (`SID-001`), tool versions, target assets, exact CLI syntax executed, execution status flags, and raw terminal responses.
- **Obstacles & Remediation Workflow**: Dedicated error logging inside each execution step (`Error Faced` and `Fix Applied`) with an **optional** 1-click button to forward obstacles and solutions directly into your permanent Troubleshooting Playbook.
- **Supporting Evidence Vault (EID)**: Artifact vault for screenshots and diagnostic output (`EID-001`). Uploaded PNG and JPEG images render cleanly in visual preview galleries with zero raw base64 code exposed in text areas.
- **Captured Credentials & Loot Vault**: Tabular credential tracker for indexing hostnames, services, usernames, password hashes, secrets, and privilege tiers during privilege escalation and pivoting.
- **Vulnerability Register (FID)**: Formal vulnerability documentation (`FID-001`) with risk severity ratings (Critical, High, Medium, Low, Info), operational impact analysis, and remediation recommendations.
- **Custom Tool Library (TID)**: Personal offline tool inventory with category tagging and reusable command syntax templates. External URLs are displayed as safe monospace text with copy buttons.
- **Preset Configurations**: Dedicated management console for configuring Target Platforms, Environment Types, and Assessment Methodology Phases that sync across project dropdowns.
- **Executive Assessment Reports & PDF Generation**: In-memory document generation combining executive summary, scope, findings, steps, and evidence into an audit deliverable with a clean **"Download PDF"** export.
- **Sanitized JSON Backups**: Full data backup and restore with optional automated secret redaction to mask passwords and sensitive tokens before exporting.

---

## Deterministic ID Architecture

The ledger organizes all assessment data using deterministic sequential prefixes:

| Prefix | Component | Purpose |
| :--- | :--- | :--- |
| **PID** | `PID-001` | Assessment Project ID (Engagement Scope & Objectives) |
| **SID** | `SID-001` | Technical Execution Step ID (Chronological Action & CLI Command) |
| **FID** | `FID-001` | Vulnerability Finding ID (Risk & Security Weakness) |
| **EID** | `EID-001` | Supporting Evidence ID (Screenshot Artifact / Log Dump) |
| **TID** | `TID-001` | Tool Inventory ID (Reference Database & CLI Template) |

---

## Tech Stack & Architecture

- **Runtime**: Electron 45 (Chromium + Node.js runtime)
- **Frontend Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with dynamic dark/light theme support
- **Icons**: Lucide React
- **Storage**: Client-side sandboxed local storage (offline)
- **Bundler**: Vite 6 & Electron Builder

---

## Getting Started & Development

### Prerequisites

- Node.js (v18 or v20+ recommended)
- npm or pnpm

### Installation

```bash
# Clone repository
git clone <repository-url>
cd <repository-directory>

# Install dependencies
npm install
```

### Running in Development

```bash
# Start Vite development server
npm run dev

# Or launch as Electron desktop app
npm run app
```

### Verifying TypeScript Compilation

```bash
npx tsc --noEmit
```

### Production Packaging

```bash
# Package for Windows (NSIS installer & Portable executable)
npm run dist:win

# Package for Linux (tar.gz archive)
npm run dist:linux
```

---

## Security & Privacy Design

1. **Offline Desktop Operation**: The Electron process operates locally, restricting external network requests.
2. **Local Data Residence**: Your projects, credentials, and evidence remain on your local computer.
3. **Local Password Hashing**: Passwords are verified locally using standard hashing routines.
4. **Sanitized Exports**: Backup files feature optional automated credential masking (`[REDACTED]`) to protect secrets during team sharing or academic submission.

---

## License & Terms of Use

All software usage is subject to the **MCybTech CAL Operating Terms & User Agreement** accessible inside the application under `Terms of Use`. Designed strictly for authorized laboratory training, educational research, and authorized security assessments.
