use rusqlite::Connection;
use std::sync::Mutex;
use crate::application::ports::invoice_repository::{InvoiceRepository, InvoiceRepositoryError};
use crate::domain::verifactu::factura::FacturaSimplificada;

pub struct SqliteInvoiceRepository {
    conn: Mutex<Connection>,
}

impl SqliteInvoiceRepository {
    pub fn new(conn: Connection) -> Self {
        Self {
            conn: Mutex::new(conn),
        }
    }
}

impl InvoiceRepository for SqliteInvoiceRepository {
    fn save_invoice(
        &self,
        factura: &FacturaSimplificada,
        hash_anterior: &str,
        hash_actual: &str,
        xml: &str,
        qr_url: &str,
    ) -> Result<(), InvoiceRepositoryError> {
        let conn = self.conn.lock().unwrap();
        
        let mut stmt = conn.prepare(
            r#"
            INSERT INTO verifactu_chain (
                id, numero_factura, nif_emisor, base_imponible_cents, 
                cuota_iva_cents, total_cents, hash_anterior, hash_actual, 
                xml_verifactu, qr_url
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
            "#,
        ).map_err(|e| InvoiceRepositoryError::DatabaseError(e.to_string()))?;

        stmt.execute(rusqlite::params![
            factura.id.to_string(),
            factura.numero_factura,
            factura.nif_emisor,
            factura.base_imponible_cents,
            factura.cuota_iva_cents,
            factura.total_cents,
            hash_anterior,
            hash_actual,
            xml,
            qr_url
        ]).map_err(|e| InvoiceRepositoryError::DatabaseError(e.to_string()))?;

        Ok(())
    }

    fn get_last_hash(&self) -> Result<Option<String>, InvoiceRepositoryError> {
        let conn = self.conn.lock().unwrap();
        
        let mut stmt = conn.prepare(
            "SELECT hash_actual FROM verifactu_chain ORDER BY created_at DESC LIMIT 1"
        ).map_err(|e| InvoiceRepositoryError::DatabaseError(e.to_string()))?;
        
        let mut rows = stmt.query([]).map_err(|e| InvoiceRepositoryError::DatabaseError(e.to_string()))?;
        
        if let Some(row) = rows.next().map_err(|e| InvoiceRepositoryError::DatabaseError(e.to_string()))? {
            let hash: String = row.get(0).map_err(|e| InvoiceRepositoryError::DatabaseError(e.to_string()))?;
            Ok(Some(hash))
        } else {
            Ok(None)
        }
    }
}
