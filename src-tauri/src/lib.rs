use tauri::{Manager, Emitter};
use tauri_plugin_deep_link::DeepLinkExt;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            log::info!("Single Instance Handler Triggered. Args: {:?}", argv);
            
             // Try to find the deep link in args
            if let Some(url) = argv.iter().find(|arg| arg.starts_with("instant-tauri://")) {
                log::info!("Deep link found: {}, emitting event", url);
                let _ = app.emit("deep-link-received", url);
            }

            // Try to better find the main window
            if let Some(window) = app.get_webview_window("main") {
                log::info!("Found main window, attempting to show and focus");
                let _ = window.show();
                let _ = window.set_focus();
                let _ = window.unminimize();
            } else {
                 log::error!("Could not find main window");
            }
        }));
    }

    builder
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_deep_link::init())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            
            #[cfg(desktop)]
            {
                match app.deep_link().register("instant-tauri") {
                    Ok(_) => log::info!("Deep link registered successfully"),
                    Err(e) => log::error!("Failed to register deep link: {}", e),
                };
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
