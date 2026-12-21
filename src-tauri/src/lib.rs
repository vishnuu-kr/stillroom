/// Runs the minimal Tauri v2 desktop window shell for StillRoom Beta UI.
/// Intentionally has no backend server or remote API — all culling UI runs locally.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running StillRoom Beta desktop shell");
}
