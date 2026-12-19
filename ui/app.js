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
import { getOccasionsForDate, isOfficialHoliday } from "./occasions.js";

const tauriCore = window.__TAURI__?.core;
const tauriEvent = window.__TAURI__?.event;

const PREFS_KEY = "nura_win11_prefs_v1";

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { lang: "fa", theme: "system", pinned: false };
}

function savePrefs(prefs) {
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

const el = {
  brandTitle: document.getElementById("brandTitle"),
  versionPill: document.getElementById("versionPill"),
  btnToday: document.getElementById("btnToday"),
  todayBtnText: document.getElementById("todayBtnText"),
  btnPin: document.getElementById("btnPin"),
  btnTheme: document.getElementById("btnTheme"),
  btnLang: document.getElementById("btnLang"),
  btnUpdate: document.getElementById("btnUpdate"),
  btnHide: document.getElementById("btnHide"),
  selectedWeekday: document.getElementById("selectedWeekday"),
  holidayChip: document.getElementById("holidayChip"),
  selectedShamsi: document.getElementById("selectedShamsi"),
  selectedGregorian: document.getElementById("selectedGregorian"),
  btnPrevMonth: document.getElementById("btnPrevMonth"),
  btnNextMonth: document.getElementById("btnNextMonth"),
  btnJumpToggle: document.getElementById("btnJumpToggle"),
  monthYearLabel: document.getElementById("monthYearLabel"),
  jumpPanel: document.getElementById("jumpPanel"),
  jumpMonth: document.getElementById("jumpMonth"),
  jumpYear: document.getElementById("jumpYear"),
  btnJumpGo: document.getElementById("btnJumpGo"),
  weekdayRow: document.getElementById("weekdayRow"),
  daysGrid: document.getElementById("daysGrid"),
  occasionsTitle: document.getElementById("occasionsTitle"),
  occasionsList: document.getElementById("occasionsList"),
  updateBar: document.getElementById("updateBar"),
  updateText: document.getElementById("updateText"),
  updateProgressTrack: document.getElementById("updateProgressTrack"),
  updateProgressFill: document.getElementById("updateProgressFill"),
  btnInstallUpdate: document.getElementById("btnInstallUpdate"),
  btnDismissUpdate: document.getElementById("btnDismissUpdate"),
};

function fmtNum(n) {
  return prefs.lang === "fa" ? toPersianDigits(n) : String(n);
}

function applyTheme() {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = prefs.theme === "system" ? (prefersDark ? "dark" : "light") : prefs.theme;
  document.documentElement.setAttribute("data-theme", resolved);
}

function applyLanguage() {
  const isFa = prefs.lang === "fa";
  document.documentElement.lang = isFa ? "fa" : "en";
  document.documentElement.dir = isFa ? "rtl" : "ltr";
  el.brandTitle.textContent = isFa ? "تقویم نورا" : "Nura Calendar";
  el.todayBtnText.textContent = isFa ? "امروز" : "Today";
  el.btnLang.textContent = isFa ? "EN" : "فا";
  el.occasionsTitle.textContent = isFa ? "مناسبت‌های روز" : "Day Occasions";
  el.btnJumpGo.textContent = isFa ? "برو" : "Go";
  el.btnInstallUpdate.textContent = isFa ? "نصب آپدیت" : "Install";
  populateJumpMonths();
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

function renderSelectedHeader() {
  const isFa = prefs.lang === "fa";
  const wIdx = jalaliWeekdayIndex(selected.jy, selected.jm, selected.jd);
  const weekdayName = isFa ? FA_WEEKDAYS_FULL[wIdx] : EN_WEEKDAYS_FULL[wIdx];
  const monthName = isFa ? FA_MONTHS[selected.jm - 1] : EN_MONTHS[selected.jm - 1];
  const greg = toGregorian(selected.jy, selected.jm, selected.jd);
  const gMonth = isFa ? GREGORIAN_MONTHS_FA[greg.gm - 1] : GREGORIAN_MONTHS_EN[greg.gm - 1];

  el.selectedWeekday.textContent = weekdayName;
  el.selectedShamsi.textContent = `${fmtNum(selected.jd)} ${monthName} ${fmtNum(selected.jy)}`;
  el.selectedGregorian.textContent = isFa
    ? `${fmtNum(greg.gd)} ${gMonth} ${fmtNum(greg.gy)}`
    : `${gMonth} ${greg.gd}, ${greg.gy}`;

  const holiday = wIdx === 6 || isOfficialHoliday(selected.jy, selected.jm, selected.jd);
  el.holidayChip.textContent = isFa ? "تعطیل رسمی" : "Holiday";
  el.holidayChip.classList.toggle("hidden", !holiday);
}

function renderOccasions() {
  const isFa = prefs.lang === "fa";
  const items = getOccasionsForDate(selected.jy, selected.jm, selected.jd);
  el.occasionsList.innerHTML = "";

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "occasion-empty";
    empty.textContent = isFa ? "مناسبت رسمی ثبت نشده است." : "No official occasions for this day.";
    el.occasionsList.appendChild(empty);
    return;
  }

  items.forEach((occ) => {
    const row = document.createElement("div");
    row.className = `occasion-item${occ.isHoliday ? " holiday" : ""}`;
    const bullet = document.createElement("span");
    bullet.className = "occasion-bullet";
    const text = document.createElement("span");
    text.className = "occasion-name";
    text.textContent = isFa ? occ.titleFa : occ.titleEn;
    row.appendChild(bullet);
    row.appendChild(text);
    el.occasionsList.appendChild(row);
  });
}

function renderGrid() {
  const isFa = prefs.lang === "fa";
  const monthName = isFa ? FA_MONTHS[viewMonth - 1] : EN_MONTHS[viewMonth - 1];
  el.monthYearLabel.textContent = `${monthName} ${fmtNum(viewYear)}`;

  const firstDayOffset = jalaliWeekdayIndex(viewYear, viewMonth, 1);
  const daysInMonth = jalaliMonthLength(viewYear, viewMonth);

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
  renderSelectedHeader();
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
}

function showUpdateMessage(text, { showInstall = false, showProgress = false } = {}) {
  el.updateBar.classList.remove("hidden");
  el.updateText.textContent = text;
  el.btnInstallUpdate.classList.toggle("hidden", !showInstall);
  el.updateProgressTrack.classList.toggle("hidden", !showProgress);
}

async function handleCheckUpdate() {
  const isFa = prefs.lang === "fa";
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
  }
});

el.btnTheme.addEventListener("click", () => {
  const order = ["system", "light", "dark"];
  prefs.theme = order[(order.indexOf(prefs.theme) + 1) % order.length];
  savePrefs(prefs);
  applyTheme();
});

el.btnLang.addEventListener("click", () => {
  prefs.lang = prefs.lang === "fa" ? "en" : "fa";
  savePrefs(prefs);
  applyLanguage();
  renderAll();
});

el.btnPin.addEventListener("click", async () => {
  prefs.pinned = !prefs.pinned;
  savePrefs(prefs);
  el.btnPin.classList.toggle("active", prefs.pinned);
  if (tauriCore) {
    try {
      await tauriCore.invoke("set_pinned", { pinned: prefs.pinned });
    } catch (_) {}
  }
});

el.btnHide.addEventListener("click", async () => {
  if (tauriCore) {
    try {
      await tauriCore.invoke("hide_widget");
    } catch (_) {}
  }
});

el.btnUpdate.addEventListener("click", handleCheckUpdate);
el.btnInstallUpdate.addEventListener("click", handleInstallUpdate);
el.btnDismissUpdate.addEventListener("click", () => el.updateBar.classList.add("hidden"));

// Schedule single midnight refresh (zero polling!)
function scheduleMidnightRefresh() {
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
  const ms = nextMidnight.getTime() - now.getTime();
  setTimeout(() => {
    today = getTodayJalali();
    renderAll();
    scheduleMidnightRefresh();
  }, ms);
}

// Init
async function init() {
  applyTheme();
  applyLanguage();
  el.btnPin.classList.toggle("active", prefs.pinned);
  renderAll();
  scheduleMidnightRefresh();

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

  if (tauriCore) {
    try {
      const ver = await tauriCore.invoke("get_app_version");
      el.versionPill.textContent = `v${ver}`;
      if (prefs.pinned) {
        await tauriCore.invoke("set_pinned", { pinned: true });
      }
    } catch (_) {}
  }

  if (tauriEvent) {
    tauriEvent.listen("trigger-update-check", handleCheckUpdate);
    tauriEvent.listen("update-progress", (event) => {
      const pct = event.payload?.percent;
      if (typeof pct === "number") {
        el.updateProgressFill.style.width = `${pct}%`;
      }
    });
  }
}

init();
