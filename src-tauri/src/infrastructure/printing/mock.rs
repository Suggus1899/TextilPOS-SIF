use tracing::info;

use crate::domain::service_order::ServiceOrder;
use crate::domain::verifactu::factura::FacturaSimplificada;
use crate::application::ports::printer_port::{PrinterError, ThermalPrinter, LabelPrinter};

/// Mock thermal printer that logs instead of printing to a real device.
pub struct MockThermalPrinter;

impl MockThermalPrinter {
    pub fn new() -> Self {
        Self
    }
}

impl ThermalPrinter for MockThermalPrinter {
    fn print_ticket(&self, factura: &FacturaSimplificada, _qr_svg: &str) -> Result<(), PrinterError> {
        info!(
            "[MOCK PRINTER] Imprimiendo ticket fiscal: {} | Total: {:.2}€ | NIF: {}",
            factura.numero_factura,
            factura.total_cents as f64 / 100.0,
            factura.nif_emisor
        );
        Ok(())
    }
}

/// Mock label printer that logs instead of printing to a real device.
pub struct MockLabelPrinter;

impl MockLabelPrinter {
    pub fn new() -> Self {
        Self
    }
}

impl LabelPrinter for MockLabelPrinter {
    fn print_label(&self, order: &ServiceOrder) -> Result<(), PrinterError> {
        info!(
            "[MOCK PRINTER] Imprimiendo etiqueta: Recogida #{} | {} prendas | Estado: {:?}",
            order.numero_recogida,
            order.items.len(),
            order.status
        );
        Ok(())
    }
}
