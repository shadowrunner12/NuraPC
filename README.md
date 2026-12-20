<div align="center">

# 🗓️ تقویم نورا برای ویندوز ۱۱ | Nura Calendar Win11

**ویجت تقویم شمسی؛ سبک، آفلاین و زیبا برای دسکتاپ ویندوز ۱۱**

Tauri v2 • Rust • رابط سبک بدون فریم‌ورک سنگین

[![Tauri](https://img.shields.io/badge/Tauri-v2-FFC131?logo=tauri&logoColor=white)](#)
[![Rust](https://img.shields.io/badge/Rust-2021-DEA584?logo=rust&logoColor=white)](#)
[![Platform](https://img.shields.io/badge/Windows-11-0078D4?logo=windows11&logoColor=white)](#)
[![Offline](https://img.shields.io/badge/100%25-Offline-0A6D94)](#)
[![Release](https://img.shields.io/github/v/release/shadowrunner12/NuraPC?color=0A6D94)](https://github.com/shadowrunner12/NuraPC/releases)

[![Build & Release Nura Calendar (Windows)](https://github.com/shadowrunner12/NuraPC/actions/workflows/release.yml/badge.svg)](https://github.com/shadowrunner12/NuraPC/actions/workflows/release.yml)

🇮🇷 فارسی &nbsp;|&nbsp; [🇬🇧 English](README.en.md)

</div>

---

## 📸 تصاویر برنامه

<div align="center">
<img src="docs/screenshots/light-fa.jpg" width="40%" alt="حالت روشن فارسی" />
<img src="docs/screenshots/dark-en.jpg" width="40%" alt="حالت تاریک انگلیسی" />

<sub>حالت روشن (فارسی) • حالت تاریک (انگلیسی)</sub>
</div>

> تصاویر بالا نمونهٔ طراحی (Mockup) هستند و ممکن است با ظاهر دقیق برنامه تفاوت داشته باشند.

<div dir="rtl">

## ✨ ویژگی‌ها

| | |
|---|---|
| 🪶 **بسیار سبک** | مصرف رم پایین با رابط بدون فریم‌ورک سنگین و مخفی‌شدن هوشمند در `System Tray` |
| 🎨 **پالت نورا** | رنگ‌های **Persian Azure & Solar Amber** در دو حالت روشن و تاریک |
| 🌍 **دوزبانه** | فارسی و انگلیسی |
| 🏛️ **تعطیلات رسمی ۱۴۰۵ و ۱۴۰۶** | داده‌های تقویم نورا، برگرفته از مؤسسه ژئوفیزیک دانشگاه تهران |
| 📌 **پین روی دسکتاپ** | حالت `Always on Top` و پرش سریع به ماه و سال دلخواه |
| 🔄 **به‌روزرسانی خودکار** | از طریق `GitHub Releases` و `tauri-plugin-updater` |
| 🤖 **انتشار خودکار** | ورک‌فلوی GitHub Actions با مدیریت نسخه (`patch` / `minor` / `major` / `custom`) |

> این نسخه عمداً بدون یادآور و همگام‌سازی است تا سبک بماند.

## 🚀 راه‌اندازی اولیه روی گیت‌هاب (فقط یک‌بار)

### ۱. آدرس مخزن برای آپدیت خودکار
در `src-tauri/tauri.conf.json` مقدار `endpoints` را تنظیم کنید:
```json
"endpoints": [
  "https://github.com/YOUR_GITHUB_USERNAME/YOUR_REPO_NAME/releases/latest/download/latest.json"
]
```

### ۲. ساخت کلید امضای آپدیت
```bash
npm install
npx tauri signer generate -w ~/.tauri/nura.key
```
- محتوای `nura.key.pub` را در `tauri.conf.json` به‌جای `REPLACE_WITH_YOUR_TAURI_PUBLIC_KEY` بگذارید.
- در **Settings → Secrets and variables → Actions** این دو Secret را بسازید:
  - `TAURI_SIGNING_PRIVATE_KEY`: کل محتوای `nura.key`
  - `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: رمز کلید (در صورت نداشتن، خالی)

### ۳. مجوز نوشتن برای Actions
در **Settings → Actions → General → Workflow permissions** گزینهٔ **Read and write permissions** را فعال کنید.

## 📦 ساخت و انتشار نسخهٔ جدید

1. به تب **Actions** بروید.
2. ورک‌فلوی **Build & Release Nura Calendar (Windows)** را انتخاب و **Run workflow** را بزنید.
3. نوع افزایش نسخه را انتخاب کنید.
4. نسخه در `package.json`، `tauri.conf.json` و `Cargo.toml` به‌روز می‌شود، تگ زده می‌شود و فایل‌های `.exe`، `.msi` و `latest.json` در **Releases** منتشر می‌شوند.

## 💻 اجرای محلی

```bash
npm install
npm run dev      # اجرای توسعه
npm run build    # ساخت نصب‌کننده
```
پیش‌نیاز: Node.js، Rust و [پیش‌نیازهای Tauri v2](https://v2.tauri.app/start/prerequisites/)

</div>

<div align="center">

⭐ اگر پروژه برایتان مفید بود، ستاره بدهید!

</div>
