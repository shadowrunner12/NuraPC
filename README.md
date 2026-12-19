# تقویم نورا برای ویندوز ۱۱ (Nura Calendar Win11 Widget)

ویجت تقویم شمسی سبک، آفلاین و بدون یادآور/همگام‌سازی برای ویندوز ۱۱، ساخته‌شده با `Tauri v2` و طراحی‌شده با پالت رنگی **Persian Azure & Solar Amber** تقویم نورا.

## ویژگی‌ها
- مصرف رم بسیار پایین (رابط کاربری بدون فریم‌ورک سنگین + مخفی شدن هوشمند در `System Tray`).
- پالت رنگی دقیق تقویم نورا در دو حالت روشن و تاریک + دوزبانه (فارسی/انگلیسی).
- داده‌های تعطیلات رسمی سال ۱۴۰۵ و ۱۴۰۶ استخراج‌شده از تقویم نورا (مؤسسه ژئوفیزیک دانشگاه تهران).
- امکان پین کردن روی دسکتاپ (`Always on Top`) و پرش سریع به ماه و سال دلخواه.
- سیستم آپدیت خودکار از طریق `GitHub Releases` (`tauri-plugin-updater`).
- ورک‌فلوی آماده `GitHub Actions` با منیجر ورژن خودکار (`patch` / `minor` / `major` / `custom`).

## راه‌اندازی اولیه روی گیت‌هاب (فقط یک بار)

### ۱. تنظیم آدرس مخزن برای آپدیت خودکار
در فایل `src-tauri/tauri.conf.json` مقدار `endpoints` را با نام کاربری و نام مخزن گیت‌هاب خود جایگزین کنید:
```json
"endpoints": [
  "https://github.com/YOUR_GITHUB_USERNAME/YOUR_REPO_NAME/releases/latest/download/latest.json"
]
```

### ۲. ساخت کلید امضای آپدیت خودکار (Tauri Updater Keypair)
روی سیستم خود (یا در ترمینال) یک بار دستور زیر را اجرا کنید:
```bash
npm install
npx tauri signer generate -w ~/.tauri/nura.key
```
- محتوای فایل عمومی (`nura.key.pub`) را در فایل `src-tauri/tauri.conf.json` جایگزین `REPLACE_WITH_YOUR_TAURI_PUBLIC_KEY` کنید.
- در مخزن گیت‌هاب خود به مسیر `Settings -> Secrets and variables -> Actions` بروید و دو کلید زیر را اضافه کنید:
  - `TAURI_SIGNING_PRIVATE_KEY`: کل محتوای فایل `nura.key`
  - `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: رمزی که هنگام ساخت کلید وارد کردید (اگر رمز نگذاشتید خالی بگذارید).

### ۳. فعال‌سازی مجوز نوشتن برای GitHub Actions
در مخزن گیت‌هاب به مسیر `Settings -> Actions -> General -> Workflow permissions` بروید و گزینه **Read and write permissions** را فعال و ذخیره کنید.

## نحوه بیلد و رلیز خودکار پس از ویرایش فایل‌ها
هر زمان فایل‌ها را روی گیت‌هاب (یا سیستم خود) تغییر دادید و پوش کردید:
1. وارد تب **Actions** در گیت‌هاب شوید.
2. ورک‌فلوی **Build & Release Nura Calendar (Windows)** را انتخاب کنید.
3. روی **Run workflow** کلیک کنید، نوع افزایش نسخه (`patch`، `minor`، `major` یا نسخه دلخواه) را انتخاب کنید و اجرا بزنید.
4. گیت‌هاب به‌صورت خودکار نسخه را در `package.json`، `tauri.conf.json` و `Cargo.toml` آپدیت می‌کند، تگ می‌زند، فایل نصبی ویندوز (`.exe` و `.msi`) و فایل `latest.json` را می‌سازد و در بخش **Releases** منتشر می‌کند.
