use crate::domain::service_order::ServiceOrder;
use crate::domain::verifactu::factura::FacturaSimplificada;
use crate::domain::verifactu::hash_chain::{compute_chained_hash, compute_seed_hash};
use crate::domain::verifactu::qr::generate_verifactu_qr;
use crate::domain::verifactu::xml_generator::generate_verifactu_xml;
use crate::application::ports::printer_port::{PrinterError, ThermalPrinter, LabelPrinter};
use crate::application::ports::invoice_repository::InvoiceRepository;
use std::sync::Arc;

pub struct PrintingService<P: ThermalPrinter, L: LabelPrinter> {
    thermal: P,
    label: L,
    invoice_repo: Arc<dyn InvoiceRepository>,
    last_hash: Option<String>,
}

impl<P: ThermalPrinter, L: LabelPrinter> PrintingService<P, L> {
    pub fn new(thermal: P, label: L, invoice_repo: Arc<dyn InvoiceRepository>) -> Self {
        // Recover last hash from DB on startup
        let last_hash = invoice_repo.get_last_hash().unwrap_or(None);
        
        Self {
            thermal,
            label,
            invoice_repo,
            last_hash,
        }
    }

    pub fn print_fiscal_ticket(
        &mut self,
        factura: &FacturaSimplificada,
    ) -> Result<(String, String), PrinterError> {
        let hash = match &self.last_hash {
            Some(prev) => compute_chained_hash(factura, prev)
                .map_err(|e| PrinterError::RenderError(e.to_string()))?,
            None => compute_seed_hash(factura),
        };

        let qr_data = generate_verifactu_qr(factura, &hash)
            .map_err(|e| PrinterError::RenderError(e.to_string()))?;

        // Generate XML
        let prev_hash_str = self.last_hash.clone().unwrap_or_default();
        let xml = generate_verifactu_xml(factura, &hash, &prev_hash_str);

        // Save to Database
        self.invoice_repo.save_invoice(factura, &prev_hash_str, &hash, &xml, &qr_data.url)
            .map_err(|e| PrinterError::RenderError(format!("Failed to save invoice: {}", e)))?;

        self.thermal.print_ticket(factura, &qr_data.svg)?;

        self.last_hash = Some(hash.clone());
        Ok((hash, qr_data.url))
    }

    pub fn print_service_label(&self, order: &ServiceOrder) -> Result<(), PrinterError> {
        self.label.print_label(order)
    }
}
