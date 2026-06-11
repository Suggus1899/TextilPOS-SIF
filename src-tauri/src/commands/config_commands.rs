use std::collections::HashMap;
use std::sync::Mutex;
use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use tauri::State;

pub struct ConfigCommandState {
    pub conn: Mutex<Connection>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ConfigResponse {
    pub success: bool,
    pub data: HashMap<String, String>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SimpleResponse {
    pub success: bool,
    pub error: Option<String>,
}

#[tauri::command]
pub fn get_company_config(state: State<'_, ConfigCommandState>) -> ConfigResponse {
    let conn = state.conn.lock().unwrap();
    let mut stmt = match conn.prepare("SELECT key, value FROM company_config") {
        Ok(s) => s,
        Err(e) => return ConfigResponse { success: false, data: HashMap::new(), error: Some(e.to_string()) },
    };

    let rows = stmt.query_map([], |row| {
        Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
    });

    match rows {
        Ok(mapped) => {
            let mut data = HashMap::new();
            for r in mapped.flatten() {
                data.insert(r.0, r.1);
            }
            ConfigResponse { success: true, data, error: None }
        }
        Err(e) => ConfigResponse { success: false, data: HashMap::new(), error: Some(e.to_string()) },
    }
}

#[tauri::command]
pub fn update_company_config(state: State<'_, ConfigCommandState>, config: HashMap<String, String>) -> SimpleResponse {
    let conn = state.conn.lock().unwrap();
    for (key, value) in &config {
        if let Err(e) = conn.execute(
            "INSERT OR REPLACE INTO company_config (key, value) VALUES (?1, ?2)",
            rusqlite::params![key, value],
        ) {
            return SimpleResponse { success: false, error: Some(e.to_string()) };
        }
    }
    SimpleResponse { success: true, error: None }
}
