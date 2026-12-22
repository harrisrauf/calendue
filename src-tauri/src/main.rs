#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]



const AUTOSTART_VALUE: &str = "Calendue";
const LEGACY_AUTOSTART_VALUE: &str = "GlassCalendar";
const RUN_KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
const KEYRING_SERVICE: &str = "glasscalendar-caldav"; // legacy name kept so saved CalDAV passwords keep working

/// Registers the app to run at Windows startup via registry.
/// Uses HKCU so no admin privileges needed.
#[tauri::command]
fn register_autostart(_app_handle: tauri::AppHandle) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::process::Command;
        // Never register a debug build: it is a console app that needs the Vite
        // dev server, so it would show a CMD window + "can't reach this page".
        if cfg!(debug_assertions) {
            return Err("Autostart is only available in release builds.".into());
        }
        // Get the path to the current exe
        let exe_path = std::env::current_exe().map_err(|e| e.to_string())?;
        // Quote the path: Windows startup entries with spaces must be quoted.
        let exe_str = format!("\"{}\"", exe_path.to_string_lossy());

        // Use reg.exe to add to startup
        let output = Command::new("reg")
            .args([
                "add",
                RUN_KEY,
                "/v",
                AUTOSTART_VALUE,
                "/t",
                "REG_SZ",
                "/d",
                &exe_str,
                "/f",
            ])
            .output()
            .map_err(|e| e.to_string())?;

        if output.status.success() {
            // Clear the pre-rename startup value if it exists.
            let _ = Command::new("reg")
                .args(["delete", RUN_KEY, "/v", LEGACY_AUTOSTART_VALUE, "/f"])
                .output();
            Ok(())
        } else {
            Err(String::from_utf8_lossy(&output.stderr).to_string())
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        // On non-Windows, just succeed silently
        let _ = _app_handle;
        Ok(())
    }
}

/// Removes the app from Windows startup.
#[tauri::command]
fn unregister_autostart() -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::process::Command;
        for value in [AUTOSTART_VALUE, LEGACY_AUTOSTART_VALUE] {
            let _ = Command::new("reg")
                .args(["delete", RUN_KEY, "/v", value, "/f"])
                .output();
        }
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        Ok(())
    }
}

use tauri::{Manager, tray::{TrayIconBuilder, MouseButton, MouseButtonState, TrayIconEvent}};

/// Stores the CalDAV password in Windows Credential Manager.
#[tauri::command]
fn save_caldav_credentials(username: String, password: String) -> Result<(), String> {
    let entry = keyring::Entry::new(KEYRING_SERVICE, &username).map_err(|e| e.to_string())?;
    entry.set_password(&password).map_err(|e| e.to_string())
}

/// Returns the stored CalDAV password, if any.
#[tauri::command]
fn load_caldav_credentials(username: String) -> Result<Option<String>, String> {
    let entry = keyring::Entry::new(KEYRING_SERVICE, &username).map_err(|e| e.to_string())?;
    match entry.get_password() {
        Ok(password) => Ok(Some(password)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

/// Removes the stored CalDAV password.
#[tauri::command]
fn delete_caldav_credentials(username: String) -> Result<(), String> {
    let entry = keyring::Entry::new(KEYRING_SERVICE, &username).map_err(|e| e.to_string())?;
    match entry.delete_credential() {
        Ok(()) => Ok(()),
        Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        // Initialize Single Instance plugin
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            // When a second instance launches, this closure runs in the primary instance.
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        // 5. Register Tauri commands
        .invoke_handler(tauri::generate_handler![
            register_autostart,
            unregister_autostart,
            save_caldav_credentials,
            load_caldav_credentials,
            delete_caldav_credentials
        ])
        .setup(|app| {
            // The fs plugin requires app-specific directories to exist before
            // they can be used, so create the data directory up front.
            if let Ok(data_dir) = app.path().app_data_dir() {
                if let Err(e) = std::fs::create_dir_all(&data_dir) {
                    eprintln!("failed to create app data directory {data_dir:?}: {e}");
                }
            }

            let show = tauri::menu::MenuItemBuilder::with_id("show", "Show Calendue").build(app)?;
            let quit = tauri::menu::MenuItemBuilder::with_id("quit", "Quit").build(app)?;
            let menu = tauri::menu::MenuBuilder::new(app)
                .item(&show)
                .separator()
                .item(&quit)
                .build()?;

            let _tray = TrayIconBuilder::new()
                .tooltip("Calendue")
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "quit" => {
                        std::process::exit(0);
                    }
                    "show" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            if window.is_visible().unwrap_or(false) {
                                let _ = window.hide();
                            } else {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    }
                })
                .build(app)?;

            Ok(())
        })
        // 7. Prevent the app from closing when "X" is clicked (Hide instead)
        .on_window_event(|window, event| match event {
            tauri::WindowEvent::CloseRequested { api, .. } => {
                let _ = window.hide();
                api.prevent_close();
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
