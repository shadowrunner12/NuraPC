import {
  EN_MONTHS,
  EN_WEEKDAYS_FULL,
  EN_WEEKDAYS_SHORT,
  FA_MONTHS,
  FA_WEEKDAYS_FULL,
  FA_WEEKDAYS_SHORT,
  GREGORIAN_MONTHS_EN,
  GREGORIAN_MONTHS_FA,
  jalaliMonthLength,
  jalaliWeekdayIndex,
  toGregorian,
  toJalali,
  toPersianDigits,
} from "./jalali.js";
import { OFFICIAL_OCCASIONS, getOccasionsForDate } from "./occasions.js";

const tauriCore = window.__TAURI__?.core;
const tauriEvent = window.__TAURI__?.event;

const PREFS_KEY = "nura_win11_prefs_v3";
const COMPACT_HEIGHT_THRESHOLD = 270;
const COMPACT_SIZE = { width: 300, height: 118 };
const DEFAULT_FULL_SIZE = { width: 360, height: 550 };

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        lang: parsed.lang || "fa",
        theme: parsed.theme || "system",
        windowMode: parsed.windowMode || "desktop",
        displayMode: parsed.displayMode || "full",
        fullSize: parsed.fullSize || { ...DEFAULT_FULL_SIZE },
        autostartInitialized: Boolean(parsed.autostartInitialized),
      };
    }
  } catch (_) {}
  return {
    lang: "fa",
    theme: "system",
    windowMode: "desktop",
    displayMode: "full",
    fullSize: { ...DEFAULT_FULL_SIZE },
    autostartInitialized: false,
  };
}

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (_) {}
}

function getTodayJalali() {
  const now = new Date();
  return toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

const prefs = loadPrefs();
let today = getTodayJalali();
let viewYear = today.jy;
let viewMonth = today.jm;
let selected = { ...today };
let programmaticResize = false;

const el = {
  brandTitle: document.getElementById("brandTitle"),
  topLangSwitch: document.getElementById("topLangSwitch"),
  btnPinQuick: document.getElementById("btnPinQuick"),
  btnSettings: document.getElementById("btnSettings"),
  btnToday: document.getElementById("btnToday"),
  footerTodayText: document.getElementById("footerTodayText"),
  btnCompactQuick: document.getElementById("btnCompactQuick"),
  compactBanner: document.getElementById("compactBanner"),
  btnExpandFromCompact: document.getElementById("btnExpandFromCompact"),
  btnSettingsFromCompact: document.getElementById("btnSettingsFromCompact"),
  compactWeekday: document.getElementById("compactWeekday"),
  compactShamsi: document.getElementById("compactShamsi"),
  compactGregorian: document.getElementById("compactGregorian"),
  btnPrevMonth: document.getElementById("btnPrevMonth"),
  btnNextMonth: document.getElementById("btnNextMonth"),
  btnJumpToggle: document.getElementById("btnJumpToggle"),
  monthYearLabel: document.getElementById("monthYearLabel"),
  gregorianRangeLabel: document.getElementById("gregorianRangeLabel"),
  jumpPanel: document.getElementById("jumpPanel"),
  jumpMonth: document.getElementById("jumpMonth"),
  jumpYear: document.getElementById("jumpYear"),
  btnJumpGo: document.getElementById("btnJumpGo"),
  weekdayRow: document.getElementById("weekdayRow"),
  daysGrid: document.getElementById("daysGrid"),
  occasionsTitle: document.getElementById("occasionsTitle"),
  occasionsScopeBadge: document.getElementById("occasionsScopeBadge"),
  occasionsList: document.getElementById("occasionsList"),
  updateBar: document.getElementById("updateBar"),
  updateText: document.getElementById("updateText"),
  updateProgressTrack: document.getElementById("updateProgressTrack"),
  updateProgressFill: document.getElementById("updateProgressFill"),
  btnInstallUpdate: document.getElementById("btnInstallUpdate"),
  btnDismissUpdate: document.getElementById("btnDismissUpdate"),
  settingsOverlay: document.getElementById("settingsOverlay"),
  settingsTitle: document.getElementById("settingsTitle"),
  btnCloseSettings: document.getElementById("btnCloseSettings"),
  lblDisplayMode: document.getElementById("lblDisplayMode"),
  optFull: document.getElementById("optFull"),
  optCompact: document.getElementById("optCompact"),
  lblWindowMode: document.getElementById("lblWindowMode"),
  optModeDesktopTitle: document.getElementById("optModeDesktopTitle"),
  optModeDesktopDesc: document.getElementById("optModeDesktopDesc"),
  optModeTopTitle: document.getElementById("optModeTopTitle"),
  optModeTopDesc: document.getElementById("optModeTopDesc"),
  optModeTrayTitle: document.getElementById("optModeTrayTitle"),
  optModeTrayDesc: document.getElementById("optModeTrayDesc"),
  lblTheme: document.getElementById("lblTheme"),
  optThemeSystem: document.getElementById("optThemeSystem"),
  optThemeLight: document.getElementById("optThemeLight"),
  optThemeDark: document.getElementById("optThemeDark"),
  lblLang: document.getElementById("lblLang"),
  btnCheckUpdateInSettings: document.getElementById("btnCheckUpdateInSettings"),
  versionCaption: document.getElementById("versionCaption"),
  segDisplayMode: document.getElementById("segDisplayMode"),
  radioWindowMode: document.getElementById("radioWindowMode"),
  segTheme: document.getElementById("segTheme"),
  segLang: document.getElementById("segLang"),
  lblAutostartTitle: document.getElementById("lblAutostartTitle"),
  lblAutostartDesc: document.getElementById("lblAutostartDesc"),
  chkAutostart: document.getElementById("chkAutostart"),
};

function fmtNum(n) {
  return prefs.lang === "fa" ? toPersianDigits(n) : String(n);
}

async function applyTheme() {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = prefs.theme === "system" ? (prefersDark ? "dark" : "light") : prefs.theme;
  document.documentElement.setAttribute("data-theme", resolved);
  if (tauriCore) {
    try {
      await tauriCore.invoke("set_glass_theme", { isDark: resolved === "dark" });
    } catch (_) {}
  }
}

function applyLanguage() {
  const isFa = prefs.lang === "fa";
  document.documentElement.lang = isFa ? "fa" : "en";
  document.documentElement.dir = isFa ? "rtl" : "ltr";
  el.brandTitle.textContent = isFa ? "تقویم نورا" : "Nura Calendar";
  el.occasionsTitle.textContent = isFa ? "مناسبت‌ها" : "Occasions";
  el.btnJumpGo.textContent = isFa ? "برو" : "Go";
  el.btnInstallUpdate.textContent = isFa ? "نصب آپدیت" : "Install";
  el.settingsTitle.textContent = isFa ? "تنظیمات" : "Settings";
  el.lblDisplayMode.textContent = isFa ? "حالت نمایش ویجت" : "Widget Display Mode";
  el.optFull.textContent = isFa ? "کامل" : "Full";
  el.optCompact.textContent = isFa ? "فشرده (فقط تاریخ)" : "Compact (Date Only)";
  el.lblWindowMode.textContent = isFa ? "رفتار پنجره در ویندوز" : "Window Behavior";
  el.optModeDesktopTitle.textContent = isFa ? "ماندن روی پس‌زمینه دسکتاپ" : "Stay on Desktop Background";
  el.optModeDesktopDesc.textContent = isFa ? "با کلیک روی پنجره‌های دیگر مخفی نمی‌شود" : "Stays behind windows and never minimizes on blur";
  el.optModeTopTitle.textContent = isFa ? "شناور روی همه پنجره‌ها" : "Always on Top";
  el.optModeTopDesc.textContent = isFa ? "همیشه بالای برنامه‌های دیگر باقی می‌ماند" : "Floats above all other windows";
  el.optModeTrayTitle.textContent = isFa ? "پنل نوار وظیفه (مخفی خودکار)" : "Taskbar Tray Flyout";
  el.optModeTrayDesc.textContent = isFa ? "با کلیک بیرون از تقویم در کنار ساعت مخفی می‌شود" : "Auto-hides to system tray when clicking outside";
  el.lblTheme.textContent = isFa ? "پوسته (تم)" : "Theme";
  el.optThemeSystem.textContent = isFa ? "سیستم" : "System";
  el.optThemeLight.textContent = isFa ? "روشن" : "Light";
  el.optThemeDark.textContent = isFa ? "تیره" : "Dark";
  el.lblLang.textContent = isFa ? "زبان" : "Language";
  el.btnCheckUpdateInSettings.textContent = isFa ? "بررسی آپدیت خودکار از گیت‌هاب" : "Check for GitHub Updates";
  el.lblAutostartTitle.textContent = isFa ? "اجرای خودکار با ویندوز" : "Start with Windows";
  el.lblAutostartDesc.textContent = isFa ? "شروع مخفی در نوار وظیفه هنگام روشن شدن سیستم" : "Starts minimized in the system tray at login";

  el.topLangSwitch.querySelectorAll(".lang-pill").forEach((b) => {
    b.classList.toggle("active", b.dataset.lang === prefs.lang);
  });
  populateJumpMonths();
}

function syncSettingsUI() {
  el.btnPinQuick.classList.toggle("active", prefs.windowMode === "top");
  el.segDisplayMode.querySelectorAll(".seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.value === prefs.displayMode);
  });
  el.radioWindowMode.querySelectorAll(".mode-card").forEach((b) => {
    b.classList.toggle("active", b.dataset.value === prefs.windowMode);
  });
  el.segTheme.querySelectorAll(".seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.value === prefs.theme);
  });
  el.segLang.querySelectorAll(".seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.value === prefs.lang);
  });
}

async function applyWindowModeToBackend() {
  if (!tauriCore) return;
  try {
    await tauriCore.invoke("set_window_mode", { mode: prefs.windowMode });
  } catch (_) {}
}

async function setDisplayMode(mode, resizeWindow = true) {
  prefs.displayMode = mode;
  document.body.classList.toggle("compact-mode", mode === "compact");
  savePrefs();
  syncSettingsUI();

  if (resizeWindow && tauriCore) {
    programmaticResize = true;
    const target = mode === "compact" ? COMPACT_SIZE : prefs.fullSize || DEFAULT_FULL_SIZE;
    try {
      await tauriCore.invoke("set_window_size", { width: target.width, height: target.height });
    } catch (_) {}
    setTimeout(() => {
      programmaticResize = false;
    }, 250);
  }
}

async function openSettings() {
  if (prefs.displayMode === "compact") {
    await setDisplayMode("full", true);
  }
  syncSettingsUI();
  el.settingsOverlay.classList.remove("hidden");
}

function closeSettings() {
  el.settingsOverlay.classList.add("hidden");
}

async function updateLiveTrayIcon() {
  if (!tauriCore) return;
  try {
    const size = 32;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, size, size);
    const r = 7;
    ctx.fillStyle = "#0A6D94";
    ctx.beginPath();
    ctx.moveTo(r, 1);
    ctx.lineTo(size - r, 1);
    ctx.quadraticCurveTo(size - 1, 1, size - 1, r);
    ctx.lineTo(size - 1, size - r);
    ctx.quadraticCurveTo(size - 1, size - 1, size - r, size - 1);
    ctx.lineTo(r, size - 1);
    ctx.quadraticCurveTo(1, size - 1, 1, size - r);
    ctx.lineTo(1, r);
    ctx.quadraticCurveTo(1, 1, r, 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#F59E0B";
    ctx.fillRect(6, 3, size - 12, 3);

    const dayStr = fmtNum(today.jd);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 17px Vazirmatn, Segoe UI, Tahoma, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(dayStr, size / 2, size / 2 + 2.5);

    const imgData = ctx.getImageData(0, 0, size, size).data;
    const isFa = prefs.lang === "fa";
    const wIdx = jalaliWeekdayIndex(today.jy, today.jm, today.jd);
    const weekday = isFa ? FA_WEEKDAYS_FULL[wIdx] : EN_WEEKDAYS_FULL[wIdx];
    const monthName = isFa ? FA_MONTHS[today.jm - 1] : EN_MONTHS[today.jm - 1];
    const tooltip = `${weekday}، ${fmtNum(today.jd)} ${monthName} ${fmtNum(today.jy)}`;

    await tauriCore.invoke("update_tray_icon", {
      rgba: Array.from(imgData),
      width: size,
      height: size,
      tooltip,
    });
  } catch (_) {}
}

function populateJumpMonths() {
  const months = prefs.lang === "fa" ? FA_MONTHS : EN_MONTHS;
  el.jumpMonth.innerHTML = "";
  months.forEach((name, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx + 1);
    opt.textContent = name;
    if (idx + 1 === viewMonth) opt.selected = true;
    el.jumpMonth.appendChild(opt);
  });
  el.jumpYear.value = String(viewYear);
}

function renderWeekdays() {
  const labels = prefs.lang === "fa" ? FA_WEEKDAYS_SHORT : EN_WEEKDAYS_SHORT;
  el.weekdayRow.innerHTML = "";
  labels.forEach((lbl, idx) => {
    const span = document.createElement("span");
    span.textContent = lbl;
    if (idx === 6) span.classList.add("friday-col");
    el.weekdayRow.appendChild(span);
  });
}

function renderCompactAndFooter() {
  const isFa = prefs.lang === "fa";
  const wIdx = jalaliWeekdayIndex(selected.jy, selected.jm, selected.jd);
  const weekdayName = isFa ? FA_WEEKDAYS_FULL[wIdx] : EN_WEEKDAYS_FULL[wIdx];
  const monthName = isFa ? FA_MONTHS[selected.jm - 1] : EN_MONTHS[selected.jm - 1];
  const greg = toGregorian(selected.jy, selected.jm, selected.jd);
  const gMonth = isFa ? GREGORIAN_MONTHS_FA[greg.gm - 1] : GREGORIAN_MONTHS_EN[greg.gm - 1];

  el.compactWeekday.textContent = weekdayName;
  el.compactShamsi.textContent = `${fmtNum(selected.jd)} ${monthName} ${fmtNum(selected.jy)}`;
  el.compactGregorian.textContent = isFa
    ? `${fmtNum(greg.gd)} ${gMonth} ${fmtNum(greg.gy)}`
    : `${gMonth} ${greg.gd}, ${greg.gy}`;

  const twIdx = jalaliWeekdayIndex(today.jy, today.jm, today.jd);
  const tWeekday = isFa ? FA_WEEKDAYS_FULL[twIdx] : EN_WEEKDAYS_FULL[twIdx];
  const tMonth = isFa ? FA_MONTHS[today.jm - 1] : EN_MONTHS[today.jm - 1];
  el.footerTodayText.textContent = isFa
    ? `امروز: ${tWeekday} ${fmtNum(today.jd)} ${tMonth} ${fmtNum(today.jy)}`
    : `Today: ${tWeekday}, ${today.jd} ${tMonth} ${today.jy}`;
}

function renderOccasions() {
  const isFa = prefs.lang === "fa";
  const yearItems = OFFICIAL_OCCASIONS[viewYear] || [];
  const monthItems = yearItems.filter((item) => item.month === viewMonth);
  const monthName = isFa ? FA_MONTHS[viewMonth - 1] : EN_MONTHS[viewMonth - 1];

  el.occasionsScopeBadge.textContent = monthName;
  el.occasionsList.innerHTML = "";

  if (!monthItems.length) {
    const empty = document.createElement("div");
    empty.className = "occasion-empty";
    empty.textContent = isFa ? "مناسبت رسمی برای این ماه ثبت نشده است." : "No official occasions for this month.";
    el.occasionsList.appendChild(empty);
    return;
  }

  monthItems.forEach((occ) => {
    const row = document.createElement("div");
    const isSelectedDay =
      selected.jy === viewYear && selected.jm === viewMonth && selected.jd === occ.day;
    row.className = `occasion-row${occ.isHoliday ? " holiday" : ""}${isSelectedDay ? " active-day" : ""}`;

    const bullet = document.createElement("span");
    bullet.className = "occ-bullet";
    bullet.textContent = "•";

    const text = document.createElement("span");
    text.className = "occ-text";
    text.textContent = isFa
      ? `${fmtNum(occ.day)} ${monthName} - ${occ.titleFa}`
      : `${occ.day} ${monthName} - ${occ.titleEn}`;

    row.appendChild(bullet);
    row.appendChild(text);
    el.occasionsList.appendChild(row);
  });
}

function renderGrid() {
  const isFa = prefs.lang === "fa";
  const monthName = isFa ? FA_MONTHS[viewMonth - 1] : EN_MONTHS[viewMonth - 1];
  el.monthYearLabel.textContent = `${monthName} ${fmtNum(viewYear)}`;

  const daysInMonth = jalaliMonthLength(viewYear, viewMonth);
  const gStart = toGregorian(viewYear, viewMonth, 1);
  const gEnd = toGregorian(viewYear, viewMonth, daysInMonth);
  const gMonths = isFa ? GREGORIAN_MONTHS_FA : GREGORIAN_MONTHS_EN;
  el.gregorianRangeLabel.textContent =
    gStart.gy === gEnd.gy
      ? `${gMonths[gStart.gm - 1]} - ${gMonths[gEnd.gm - 1]} ${fmtNum(gEnd.gy)}`
      : `${gMonths[gStart.gm - 1]} ${fmtNum(gStart.gy)} - ${gMonths[gEnd.gm - 1]} ${fmtNum(gEnd.gy)}`;

  const firstDayOffset = jalaliWeekdayIndex(viewYear, viewMonth, 1);
  el.daysGrid.innerHTML = "";

  for (let i = 0; i < firstDayOffset; i += 1) {
    const empty = document.createElement("div");
    empty.className = "day-cell empty";
    el.daysGrid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const btn = document.createElement("button");
    btn.className = "day-cell";
    btn.textContent = fmtNum(day);

    const wIdx = (firstDayOffset + day - 1) % 7;
    const occasions = getOccasionsForDate(viewYear, viewMonth, day);
    const holiday = wIdx === 6 || occasions.some((o) => o.isHoliday);

    if (holiday) btn.classList.add("holiday");
    if (viewYear === today.jy && viewMonth === today.jm && day === today.jd) {
      btn.classList.add("today");
    }
    if (viewYear === selected.jy && viewMonth === selected.jm && day === selected.jd) {
      btn.classList.add("selected");
    }

    if (occasions.length > 0) {
      const dot = document.createElement("span");
      dot.className = "occasion-dot";
      btn.appendChild(dot);
    }

    btn.addEventListener("click", () => {
      selected = { jy: viewYear, jm: viewMonth, jd: day };
      renderAll();
    });

    el.daysGrid.appendChild(btn);
  }
}

function renderAll() {
  renderWeekdays();
  renderCompactAndFooter();
  renderGrid();
  renderOccasions();
}

function shiftMonth(delta) {
  viewMonth += delta;
  if (viewMonth > 12) {
    viewMonth = 1;
    viewYear += 1;
  } else if (viewMonth < 1) {
    viewMonth = 12;
    viewYear -= 1;
  }
  populateJumpMonths();
  renderGrid();
  renderOccasions();
}

function showUpdateMessage(text, { showInstall = false, showProgress = false } = {}) {
  el.updateBar.classList.remove("hidden");
  el.updateText.textContent = text;
  el.btnInstallUpdate.classList.toggle("hidden", !showInstall);
  el.updateProgressTrack.classList.toggle("hidden", !showProgress);
}

async function handleCheckUpdate() {
  const isFa = prefs.lang === "fa";
  closeSettings();
  if (prefs.displayMode === "compact") {
    await setDisplayMode("full", true);
  }
  if (!tauriCore) {
    showUpdateMessage(isFa ? "بررسی آپدیت فقط در نسخه دسکتاپ فعال است." : "Updater works in desktop app only.");
    return;
  }
  showUpdateMessage(isFa ? "در حال بررسی نسخه جدید در گیت‌هاب..." : "Checking GitHub for updates...");
  try {
    const info = await tauriCore.invoke("check_for_update");
    if (info.available) {
      showUpdateMessage(
        isFa ? `نسخه جدید ${info.latestVersion} آماده نصب است.` : `Version ${info.latestVersion} is available.`,
        { showInstall: true }
      );
    } else {
      showUpdateMessage(isFa ? `نسخه شما (${info.currentVersion}) به‌روز است.` : `Up to date (${info.currentVersion}).`);
    }
  } catch (err) {
    showUpdateMessage(isFa ? `خطا در بررسی آپدیت: ${err}` : `Update check failed: ${err}`);
  }
}

async function handleInstallUpdate() {
  const isFa = prefs.lang === "fa";
  if (!tauriCore) return;
  el.updateProgressFill.style.width = "0%";
  showUpdateMessage(isFa ? "در حال دانلود و نصب آپدیت..." : "Downloading & installing update...", {
    showInstall: false,
    showProgress: true,
  });
  try {
    await tauriCore.invoke("install_update");
  } catch (err) {
    showUpdateMessage(isFa ? `خطا در نصب آپدیت: ${err}` : `Install failed: ${err}`);
  }
}

window.addEventListener("resize", () => {
  if (programmaticResize) return;
  const h = window.innerHeight;
  const w = window.innerWidth;
  const shouldBeCompact = h < COMPACT_HEIGHT_THRESHOLD;
  if (shouldBeCompact && prefs.displayMode !== "compact") {
    prefs.displayMode = "compact";
    document.body.classList.add("compact-mode");
    el.settingsOverlay.classList.add("hidden");
    savePrefs();
    syncSettingsUI();
  } else if (!shouldBeCompact) {
    if (prefs.displayMode !== "full") {
      prefs.displayMode = "full";
      document.body.classList.remove("compact-mode");
    }
    prefs.fullSize = { width: Math.max(320, w), height: Math.max(460, h) };
    savePrefs();
    syncSettingsUI();
  }
});

// Event Listeners
el.btnPrevMonth.addEventListener("click", () => shiftMonth(-1));
el.btnNextMonth.addEventListener("click", () => shiftMonth(1));

el.daysGrid.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    shiftMonth(e.deltaY > 0 ? 1 : -1);
  },
  { passive: false }
);

el.btnToday.addEventListener("click", () => {
  today = getTodayJalali();
  viewYear = today.jy;
  viewMonth = today.jm;
  selected = { ...today };
  el.jumpPanel.classList.add("hidden");
  renderAll();
});

el.btnJumpToggle.addEventListener("click", () => {
  populateJumpMonths();
  el.jumpPanel.classList.toggle("hidden");
});

el.btnJumpGo.addEventListener("click", () => {
  const y = Number(el.jumpYear.value);
  const m = Number(el.jumpMonth.value);
  if (y >= 1300 && y <= 1500 && m >= 1 && m <= 12) {
    viewYear = y;
    viewMonth = m;
    el.jumpPanel.classList.add("hidden");
    renderGrid();
    renderOccasions();
  }
});

el.topLangSwitch.addEventListener("click", (e) => {
  const btn = e.target.closest(".lang-pill");
  if (!btn || btn.dataset.lang === prefs.lang) return;
  prefs.lang = btn.dataset.lang;
  savePrefs();
  applyLanguage();
  renderAll();
  syncSettingsUI();
  updateLiveTrayIcon();
});

el.btnPinQuick.addEventListener("click", async () => {
  prefs.windowMode = prefs.windowMode === "top" ? "desktop" : "top";
  savePrefs();
  syncSettingsUI();
  await applyWindowModeToBackend();
});

el.btnCompactQuick.addEventListener("click", () => setDisplayMode("compact", true));
el.btnExpandFromCompact.addEventListener("click", () => setDisplayMode("full", true));
el.compactBanner.addEventListener("dblclick", () => {
  if (prefs.displayMode === "compact") setDisplayMode("full", true);
});

el.btnSettings.addEventListener("click", openSettings);
el.btnSettingsFromCompact.addEventListener("click", openSettings);
el.btnCloseSettings.addEventListener("click", closeSettings);

el.segDisplayMode.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  closeSettings();
  setDisplayMode(btn.dataset.value, true);
});

el.radioWindowMode.addEventListener("click", async (e) => {
  const btn = e.target.closest(".mode-card");
  if (!btn) return;
  prefs.windowMode = btn.dataset.value;
  savePrefs();
  syncSettingsUI();
  await applyWindowModeToBackend();
});

el.segTheme.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  prefs.theme = btn.dataset.value;
  savePrefs();
  applyTheme();
  syncSettingsUI();
});

el.segLang.addEventListener("click", (e) => {
  const btn = e.target.closest(".seg-btn");
  if (!btn) return;
  prefs.lang = btn.dataset.value;
  savePrefs();
  applyLanguage();
  renderAll();
  syncSettingsUI();
  updateLiveTrayIcon();
});

el.chkAutostart.addEventListener("change", async () => {
  if (!tauriCore) return;
  try {
    const state = await tauriCore.invoke("set_autostart", { enabled: el.chkAutostart.checked });
    el.chkAutostart.checked = Boolean(state);
  } catch (_) {
    el.chkAutostart.checked = !el.chkAutostart.checked;
  }
});

el.btnCheckUpdateInSettings.addEventListener("click", handleCheckUpdate);
el.btnInstallUpdate.addEventListener("click", handleInstallUpdate);
el.btnDismissUpdate.addEventListener("click", () => el.updateBar.classList.add("hidden"));

function scheduleMidnightRefresh() {
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
  const ms = nextMidnight.getTime() - now.getTime();
  setTimeout(() => {
    today = getTodayJalali();
    renderAll();
    updateLiveTrayIcon();
    scheduleMidnightRefresh();
  }, ms);
}

async function init() {
  await applyTheme();
  applyLanguage();
  syncSettingsUI();
  renderAll();
  scheduleMidnightRefresh();

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

  if (tauriCore) {
    try {
      const ver = await tauriCore.invoke("get_app_version");
      el.versionCaption.textContent = `v${ver}`;
      await applyWindowModeToBackend();
      await setDisplayMode(prefs.displayMode, true);
      if (!prefs.autostartInitialized) {
        try {
          const enabled = await tauriCore.invoke("set_autostart", { enabled: true });
          el.chkAutostart.checked = Boolean(enabled);
          prefs.autostartInitialized = true;
          savePrefs();
        } catch (_) {}
      } else {
        try {
          const enabled = await tauriCore.invoke("get_autostart");
          el.chkAutostart.checked = Boolean(enabled);
        } catch (_) {}
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(updateLiveTrayIcon);
      } else {
        updateLiveTrayIcon();
      }
    } catch (_) {}
  }

  if (tauriEvent) {
    tauriEvent.listen("trigger-update-check", handleCheckUpdate);
    tauriEvent.listen("open-settings", openSettings);
    tauriEvent.listen("update-progress", (event) => {
      const pct = event.payload?.percent;
      if (typeof pct === "number") {
        el.updateProgressFill.style.width = `${pct}%`;
      }
    });
  }
}

init();
