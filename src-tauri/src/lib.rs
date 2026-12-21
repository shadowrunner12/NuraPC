use serde::Serialize;
use std::sync::Mutex;
use tauri::{
    image::Image,
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, Size, State, WindowEvent,
};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};
use tauri_plugin_updater::UpdaterExt;

#[cfg(target_os = "windows")]
use window_vibrancy::apply_acrylic;

struct AppState {
    window_mode: Mutex<String>, // "desktop" | "top" | "tray"
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct UpdateInfo {
    available: bool,
    current_version: String,
    latest_version: Option<String>,
    body: Option<String>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct UpdateProgress {
    downloaded: u64,
    total: Option<u64>,
    percent: Option<u8>,
}

fn position_near_tray(window: &tauri::WebviewWindow) {
    if let Ok(Some(monitor)) = window.current_monitor() {
        let screen_size = monitor.size();
        let screen_pos = monitor.position();
        if let Ok(win_size) = window.outer_size() {
            let margin_x = 14i32;
            let taskbar_offset = 58i32;
            let x = screen_pos.x + (screen_size.width as i32) - (win_size.width as i32) - margin_x;
            let y = screen_pos.y + (screen_size.height as i32) - (win_size.height as i32) - taskbar_offset;
            let _ = window.set_position(PhysicalPosition::new(x.max(0), y.max(0)));
        }
    }
}

fn apply_glass_backdrop(window: &tauri::WebviewWindow, is_dark: bool) {
    #[cfg(target_os = "windows")]
    {
        let tint = if is_dark {
            Some((16, 24, 33, 150))
        } else {
            Some((245, 249, 252, 205))
        };
        let _ = apply_acrylic(window, tint);
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (window, is_dark);
    }
}

fn apply_window_mode(window: &tauri::WebviewWindow, mode: &str) {
    match mode {
        "top" => {
            let _ = window.set_always_on_bottom(false);
            let _ = window.set_always_on_top(true);
        }
        "tray" => {
            let _ = window.set_always_on_bottom(false);
            let _ = window.set_always_on_top(true);
        }
        _ => {
            let _ = window.set_always_on_top(false);
            let _ = window.set_always_on_bottom(true);
        }
    }
}

fn toggle_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let mode = app
            .state::<AppState>()
            .window_mode
            .lock()
            .map(|m| m.clone())
            .unwrap_or_else(|_| "desktop".into());

        let is_visible = window.is_visible().unwrap_or(false);
        if is_visible && mode == "tray" {
            let _ = window.hide();
        } else if is_visible {
            let _ = window.set_focus();
        } else {
            if mode == "tray" {
                position_near_tray(&window);
            }
            let _ = window.show();
            apply_window_mode(&window, &mode);
            let _ = window.set_focus();
        }
    }
}

#[tauri::command]
fn get_autostart(app: AppHandle) -> Result<bool, String> {
    app.autolaunch().is_enabled().map_err(|e| e.to_string())
}

#[tauri::command]
fn set_autostart(app: AppHandle, enabled: bool) -> Result<bool, String> {
    let manager = app.autolaunch();
    if enabled {
        manager.enable().map_err(|e| e.to_string())?;
    } else {
        manager.disable().map_err(|e| e.to_string())?;
    }
    manager.is_enabled().map_err(|e| e.to_string())
}

#[tauri::command]
fn set_glass_theme(app: AppHandle, is_dark: bool) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        apply_glass_backdrop(&window, is_dark);
    }
    Ok(())
}

#[tauri::command]
fn set_window_mode(app: AppHandle, state: State<'_, AppState>, mode: String) -> Result<String, String> {
    let normalized = match mode.as_str() {
        "top" => "top".to_string(),
        "tray" => "tray".to_string(),
        _ => "desktop".to_string(),
    };
    if let Ok(mut guard) = state.window_mode.lock() {
        *guard = normalized.clone();
    }
    if let Some(window) = app.get_webview_window("main") {
        apply_window_mode(&window, &normalized);
    }
    Ok(normalized)
}

#[tauri::command]
fn set_window_size(app: AppHandle, width: f64, height: f64) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window
            .set_size(Size::Logical(LogicalSize::new(width, height)))
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn update_tray_icon(
    app: AppHandle,
    rgba: Vec<u8>,
    width: u32,
    height: u32,
    tooltip: String,
) -> Result<(), String> {
    if let Some(tray) = app.tray_by_id("nura-tray") {
        let expected_len = (width as usize).saturating_mul(height as usize).saturating_mul(4);
        if rgba.len() == expected_len && width > 0 && height > 0 {
            let img = Image::new_owned(rgba, width, height);
            tray.set_icon(Some(img)).map_err(|e| e.to_string())?;
        }
        let _ = tray.set_tooltip(Some(&tooltip));
    }
    Ok(())
}

#[tauri::command]
fn hide_widget(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn get_app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

#[tauri::command]
async fn check_for_update(app: AppHandle) -> Result<UpdateInfo, String> {
    let current_version = app.package_info().version.to_string();
    let updater = app.updater().map_err(|e| e.to_string())?;
    match updater.check().await.map_err(|e| e.to_string())? {
        Some(update) => Ok(UpdateInfo {
            available: true,
            current_version,
            latest_version: Some(update.version.clone()),
            body: update.body.clone(),
        }),
        None => Ok(UpdateInfo {
            available: false,
            current_version,
            latest_version: None,
            body: None,
        }),
    }
}

#[tauri::command]
async fn install_update(app: AppHandle) -> Result<(), String> {
    let updater = app.updater().map_err(|e| e.to_string())?;
    let Some(update) = updater.check().await.map_err(|e| e.to_string())? else {
        return Err("No update available".into());
    };

    let app_for_progress = app.clone();
    let mut downloaded: u64 = 0;

    update
        .download_and_install(
            move |chunk_length, content_length| {
                downloaded += chunk_length as u64;
                let percent = content_length.and_then(|total| {
                    if total > 0 {
                        Some(((downloaded.saturating_mul(100)) / total).min(100) as u8)
                    } else {
                        None
                    }
                });
                let _ = app_for_progress.emit(
                    "update-progress",
                    UpdateProgress {
                        downloaded,
                        total: content_length,
                        percent,
                    },
                );
            },
            || {},
        )
        .await
        .map_err(|e| e.to_string())?;

    app.restart();
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let started_minimized = std::env::args().any(|arg| arg == "--minimized");

    tauri::Builder::default()
        .manage(AppState {
            window_mode: Mutex::new("desktop".to_string()),
        })
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .setup(move |app| {
            let show_i = MenuItem::with_id(app, "toggle", "نمایش / مخفی کردن تقویم", true, None::<&str>)?;
            let settings_i = MenuItem::with_id(app, "settings", "تنظیمات", true, None::<&str>)?;
            let update_i = MenuItem::with_id(app, "check_update", "بررسی آپدیت", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "خروج", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_i, &settings_i, &update_i, &quit_i])?;

            let _tray = TrayIconBuilder::with_id("nura-tray")
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("تقویم نورا | Nura Calendar")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "toggle" => toggle_window(app),
                    "settings" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                            let _ = window.emit("open-settings", ());
                        }
                    }
                    "check_update" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                            let _ = window.emit("trigger-update-check", ());
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_window(tray.app_handle());
                    }
                })
                .build(app)?;

            if let Some(window) = app.get_webview_window("main") {
                position_near_tray(&window);
                apply_window_mode(&window, "desktop");
                apply_glass_backdrop(&window, true);
                if !started_minimized {
                    let _ = window.show();
                }

                let win_clone = window.clone();
                let app_handle = app.handle().clone();
                window.on_window_event(move |event| match event {
                    WindowEvent::Focused(false) => {
                        let mode = app_handle
                            .state::<AppState>()
                            .window_mode
                            .lock()
                            .map(|m| m.clone())
                            .unwrap_or_else(|_| "desktop".into());
                        if mode == "tray" {
                            let _ = win_clone.hide();
                        }
                    }
                    WindowEvent::CloseRequested { api, .. } => {
                        api.prevent_close();
                        let _ = win_clone.hide();
                    }
                    _ => {}
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_autostart,
            set_autostart,
            set_glass_theme,
            set_window_mode,
            set_window_size,
            update_tray_icon,
            hide_widget,
            get_app_version,
            check_for_update,
            install_update
        ])
        .run(tauri::generate_context!())
        .expect("error while running Nura Calendar");
}
