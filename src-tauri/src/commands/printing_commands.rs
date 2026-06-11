use std::sync::Mutex;
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::domain::service_order::ServiceOrder;
use crate::domain::verifactu::factura::FacturaSimplificada;
use crate::application::services::printing_service::PrintingService;
use crate::infrastructure::printing::mock::{MockThermalPrinter, MockLabelPrinter};

pub struct PrintingCommandState {
    pub service: Mutex<PrintingService<MockThermalPrinter, MockLabelPrinter>>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct PrintTicketResponse {
    pub success: bool,
    pub hash: Option<String>,
    pub qr_url: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct PrintLabelResponse {
    pub success: bool,
    pub error: Option<String>,
}

/// Comando Tauri: Recibe una factura simplificada y la imprime en la EPSON TM-T88.
/// Dispara el cálculo del hash encadenado VeriFactu, genera el QR y envía
/// los comandos ESC/POS a la impresora térmica.
#[tauri::command]
pub fn print_fiscal_ticket(
    state: State<'_, PrintingCommandState>,
    factura: FacturaSimplificada,
) -> PrintTicketResponse {
    let mut service = match state.service.lock() {
        Ok(s) => s,
        Err(e) => {
            return PrintTicketResponse {
                success: false,
                hash: None,
                qr_url: None,
                error: Some(format!("Mutex poisoned: {}", e)),
            }
        }
    };

    match service.print_fiscal_ticket(&factura) {
        Ok((hash, qr_url)) => PrintTicketResponse {
            success: true,
            hash: Some(hash),
            qr_url: Some(qr_url),
            error: None,
        },
        Err(e) => PrintTicketResponse {
            success: false,
            hash: None,
            qr_url: None,
            error: Some(e.to_string()),
        },
    }
}

/// Comando Tauri: Recibe un encargo de servicio y lo imprime como etiqueta
/// en la impresora Brother TD-4210D.
#[tauri::command]
pub fn print_service_label(
    state: State<'_, PrintingCommandState>,
    order: ServiceOrder,
) -> PrintLabelResponse {
    let service = match state.service.lock() {
        Ok(s) => s,
        Err(e) => {
            return PrintLabelResponse {
                success: false,
                error: Some(format!("Mutex poisoned: {}", e)),
            }
        }
    };

    match service.print_service_label(&order) {
        Ok(_) => PrintLabelResponse {
            success: true,
            error: None,
        },
        Err(e) => PrintLabelResponse {
            success: false,
            error: Some(e.to_string()),
        },
    }
}
