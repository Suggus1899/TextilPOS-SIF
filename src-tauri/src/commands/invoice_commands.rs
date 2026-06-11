use serde::{Deserialize, Serialize};
use tauri::State;

use crate::commands::order_commands::OrderCommandState;

#[derive(Debug, Serialize, Deserialize)]
pub struct InvoiceRecord {
    pub id: String,
    pub numero_factura: String,
    pub nif_emisor: String,
    pub base_imponible_cents: i64,
    pub cuota_iva_cents: i64,
    pub total_cents: i64,
    pub hash_actual: String,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct InvoiceListResponse {
    pub success: bool,
    pub data: Vec<InvoiceRecord>,
    pub error: Option<String>,
}

#[tauri::command]
pub fn list_invoices(state: State<'_, crate::commands::config_commands::ConfigCommandState>) -> InvoiceListResponse {
    let conn = state.conn.lock().unwrap();
    let mut stmt = match conn.prepare(
        "SELECT id, numero_factura, nif_emisor, base_imponible_cents, cuota_iva_cents, total_cents, hash_actual, created_at FROM verifactu_chain ORDER BY created_at DESC"
    ) {
        Ok(s) => s,
        Err(e) => return InvoiceListResponse { success: false, data: vec![], error: Some(e.to_string()) },
    };

    let rows = stmt.query_map([], |row| {
        Ok(InvoiceRecord {
            id: row.get(0)?,
            numero_factura: row.get(1)?,
            nif_emisor: row.get(2)?,
            base_imponible_cents: row.get(3)?,
            cuota_iva_cents: row.get(4)?,
            total_cents: row.get(5)?,
            hash_actual: row.get(6)?,
            created_at: row.get(7)?,
        })
    });

    match rows {
        Ok(mapped) => {
            let data: Vec<InvoiceRecord> = mapped.filter_map(|r| r.ok()).collect();
            InvoiceListResponse { success: true, data, error: None }
        }
        Err(e) => InvoiceListResponse { success: false, data: vec![], error: Some(e.to_string()) },
    }
}
