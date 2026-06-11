use serde::{Deserialize, Serialize};
use tauri::State;
use uuid::Uuid;

use crate::domain::garment::{GarmentType, CreateGarmentType};

#[derive(Debug, Serialize, Deserialize)]
pub struct GarmentResponse {
    pub success: bool,
    pub data: Option<GarmentType>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct GarmentListResponse {
    pub success: bool,
    pub data: Vec<GarmentType>,
    pub error: Option<String>,
}

#[tauri::command]
pub fn list_garment_types(state: State<'_, crate::commands::config_commands::ConfigCommandState>) -> GarmentListResponse {
    let conn = state.conn.lock().unwrap();
    let mut stmt = match conn.prepare("SELECT id, category, name, base_price_cents, description FROM garment_types ORDER BY category, name") {
        Ok(s) => s,
        Err(e) => return GarmentListResponse { success: false, data: vec![], error: Some(e.to_string()) },
    };

    let rows = stmt.query_map([], |row| {
        Ok(GarmentType {
            id: Uuid::parse_str(&row.get::<_, String>(0)?).unwrap_or_default(),
            category: row.get(1)?,
            name: row.get(2)?,
            base_price_cents: row.get(3)?,
            description: row.get(4)?,
        })
    });

    match rows {
        Ok(mapped) => {
            let data: Vec<GarmentType> = mapped.filter_map(|r| r.ok()).collect();
            GarmentListResponse { success: true, data, error: None }
        }
        Err(e) => GarmentListResponse { success: false, data: vec![], error: Some(e.to_string()) },
    }
}

#[tauri::command]
pub fn create_garment_type(state: State<'_, crate::commands::config_commands::ConfigCommandState>, input: CreateGarmentType) -> GarmentResponse {
    let conn = state.conn.lock().unwrap();
    let id = Uuid::new_v4();
    match conn.execute(
        "INSERT INTO garment_types (id, category, name, base_price_cents, description) VALUES (?1, ?2, ?3, ?4, ?5)",
        rusqlite::params![id.to_string(), input.category, input.name, input.base_price_cents, input.description],
    ) {
        Ok(_) => GarmentResponse {
            success: true,
            data: Some(GarmentType { id, category: input.category, name: input.name, base_price_cents: input.base_price_cents, description: input.description }),
            error: None,
        },
        Err(e) => GarmentResponse { success: false, data: None, error: Some(e.to_string()) },
    }
}

#[tauri::command]
pub fn update_garment_type(state: State<'_, crate::commands::config_commands::ConfigCommandState>, input: GarmentType) -> GarmentResponse {
    let conn = state.conn.lock().unwrap();
    match conn.execute(
        "UPDATE garment_types SET category = ?1, name = ?2, base_price_cents = ?3, description = ?4 WHERE id = ?5",
        rusqlite::params![input.category, input.name, input.base_price_cents, input.description, input.id.to_string()],
    ) {
        Ok(_) => GarmentResponse { success: true, data: Some(input), error: None },
        Err(e) => GarmentResponse { success: false, data: None, error: Some(e.to_string()) },
    }
}

#[tauri::command]
pub fn delete_garment_type(state: State<'_, crate::commands::config_commands::ConfigCommandState>, id: String) -> GarmentResponse {
    let conn = state.conn.lock().unwrap();
    match conn.execute("DELETE FROM garment_types WHERE id = ?1", rusqlite::params![id]) {
        Ok(_) => GarmentResponse { success: true, data: None, error: None },
        Err(e) => GarmentResponse { success: false, data: None, error: Some(e.to_string()) },
    }
}
