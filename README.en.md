<div align="center">

# 🗓️ Nura Calendar for Windows 11 (تقویم نورا)

**A lightweight, offline Persian (Shamsi) calendar widget for the Windows 11 desktop**

Tauri v2 • Rust • Lightweight framework-free UI

[![Tauri](https://img.shields.io/badge/Tauri-v2-FFC131?logo=tauri&logoColor=white)](#)
[![Rust](https://img.shields.io/badge/Rust-2021-DEA584?logo=rust&logoColor=white)](#)
[![Platform](https://img.shields.io/badge/Windows-11-0078D4?logo=windows11&logoColor=white)](#)
[![Offline](https://img.shields.io/badge/100%25-Offline-0A6D94)](#)
[![Release](https://img.shields.io/github/v/release/shadowrunner12/NuraPC?color=0A6D94)](https://github.com/shadowrunner12/NuraPC/releases)

[🇮🇷 فارسی](README.md) &nbsp;|&nbsp; 🇬🇧 English

</div>

---

## 📸 Screenshots

<div align="center">
<img src="docs/screenshots/light-fa.jpg" width="40%" alt="Light theme (Persian)" />
<img src="docs/screenshots/dark-en.jpg" width="40%" alt="Dark theme (English)" />

<sub>Light (Persian) • Dark (English)</sub>
</div>

> The images above are design mockups and may differ slightly from the exact UI.

## ✨ Features

| | |
|---|---|
| 🪶 **Very light** | Low RAM: framework-free UI and smart hiding in the `System Tray` |
| 🎨 **Nura palette** | **Persian Azure & Solar Amber** in light and dark modes |
| 🌍 **Bilingual** | Persian and English |
| 🏛️ **Official holidays 1405 & 1406** | Data from Nura Calendar, sourced from the Institute of Geophysics, University of Tehran |
| 📌 **Pin to desktop** | `Always on Top` mode and quick jump to any month/year |
| 🔄 **Auto-update** | Via `GitHub Releases` and `tauri-plugin-updater` |
| 🤖 **Automated releases** | GitHub Actions workflow with version manager (`patch` / `minor` / `major` / `custom`) |

> This edition intentionally has no reminders or sync, to stay lightweight.

## 🚀 First-time GitHub setup (once)

### 1. Set the repository for auto-update
In `src-tauri/tauri.conf.json`, set `endpoints`:
```json
"endpoints": [
  "https://github.com/YOUR_GITHUB_USERNAME/YOUR_REPO_NAME/releases/latest/download/latest.json"
]
```

### 2. Generate the updater signing keypair
```bash
npm install
npx tauri signer generate -w ~/.tauri/nura.key
```
- Put the content of `nura.key.pub` in `tauri.conf.json` instead of `REPLACE_WITH_YOUR_TAURI_PUBLIC_KEY`.
- Under **Settings → Secrets and variables → Actions** add:
  - `TAURI_SIGNING_PRIVATE_KEY`: full content of `nura.key`
  - `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: the key password (empty if none)

### 3. Allow Actions to write
Under **Settings → Actions → General → Workflow permissions** enable **Read and write permissions**.

## 📦 Build & release a new version

1. Open the **Actions** tab.
2. Select **Build & Release Nura Calendar (Windows)** and click **Run workflow**.
3. Choose the version bump type.
4. The version is updated in `package.json`, `tauri.conf.json` and `Cargo.toml`, a tag is created, and the `.exe`, `.msi` and `latest.json` are published under **Releases**.

## 💻 Run locally

```bash
npm install
npm run dev      # development
npm run build    # build installer
```
Requirements: Node.js, Rust and the [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/)

<div align="center">

⭐ If you like this project, give it a star!

</div>
