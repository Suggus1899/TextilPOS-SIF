use crate::domain::service_order::ServiceOrder;
use crate::domain::verifactu::factura::FacturaSimplificada;

#[derive(Debug, thiserror::Error)]
pub enum PrinterError {
    #[error("Printer not found: {0}")]
    NotFound(String),
    #[error("Communication error: {0}")]
    Communication(String),
    #[error("Port error: {0}")]
    Port(String),
    #[error("Failed to render ticket: {0}")]
    RenderError(String),
}

/// Puerto que abstrae la impresión de tickets y etiquetas.
pub trait ThermalPrinter: Send {
    fn print_ticket(&self, factura: &FacturaSimplificada, qr_svg: &str) -> Result<(), PrinterError>;
}

pub trait LabelPrinter: Send {
    fn print_label(&self, order: &ServiceOrder) -> Result<(), PrinterError>;
}
