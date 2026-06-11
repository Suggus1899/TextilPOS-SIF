use crate::domain::verifactu::factura::FacturaSimplificada;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum InvoiceRepositoryError {
    #[error("Database error: {0}")]
    DatabaseError(String),
    #[error("Not found")]
    NotFound,
}

pub trait InvoiceRepository: Send + Sync {
    fn save_invoice(&self, factura: &FacturaSimplificada, hash_anterior: &str, hash_actual: &str, xml: &str, qr_url: &str) -> Result<(), InvoiceRepositoryError>;
    fn get_last_hash(&self) -> Result<Option<String>, InvoiceRepositoryError>;
}
