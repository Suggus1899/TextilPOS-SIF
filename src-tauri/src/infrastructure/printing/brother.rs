use crate::domain::service_order::ServiceOrder;
use crate::application::ports::printer_port::{PrinterError, LabelPrinter};

pub struct BrotherTDLabelPrinter {
    port_name: String,
}

impl BrotherTDLabelPrinter {
    pub fn new(port_name: &str) -> Self {
        Self {
            port_name: port_name.to_string(),
        }
    }

    fn generate_label_zpl(&self, order: &ServiceOrder) -> Result<Vec<u8>, PrinterError> {
        let items_desc: String = order
            .items
            .iter()
            .map(|item| {
                format!(
                    "{} x{}",
                    item.garment_description,
                    item.quantity
                )
            })
            .collect::<Vec<_>>()
            .join(", ");

        let label = format!(
            "^XA
^FO50,50^ADN,36,20^FDVERITEX POS^FS
^FO50,110^ADN,18,10^FDOrden: {order_id}^FS
^FO50,160^ADN,18,10^FD{items}^FS
^FO50,230^ADN,18,10^FDEstado: {status}^FS
^FO50,280^BCN,80,Y,N,N^FD{order_id}^FS
^XZ",
            order_id = order.id.to_string(),
            items = items_desc,
            status = match order.status {
                crate::domain::service_order::OrderStatus::Recibido => "RECIBIDO",
                crate::domain::service_order::OrderStatus::EnProceso => "EN PROCESO",
                crate::domain::service_order::OrderStatus::Listo => "LISTO",
                crate::domain::service_order::OrderStatus::Entregado => "ENTREGADO",
            },
        );

        Ok(label.into_bytes())
    }
}

impl LabelPrinter for BrotherTDLabelPrinter {
    fn print_label(&self, order: &ServiceOrder) -> Result<(), PrinterError> {
        let zpl_data = self.generate_label_zpl(order)?;

        let mut port = serialport::new(&self.port_name, 9600)
            .timeout(std::time::Duration::from_secs(10))
            .open()
            .map_err(|e| PrinterError::Port(format!("Cannot open {}: {}", self.port_name, e)))?;

        use std::io::Write;
        port.write_all(&zpl_data)
            .map_err(|e| PrinterError::Communication(e.to_string()))?;
        port.flush()
            .map_err(|e| PrinterError::Communication(e.to_string()))?;

        Ok(())
    }
}
