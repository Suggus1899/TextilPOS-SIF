use std::io::Write;
use std::time::Duration;

use serialport::SerialPort;

use crate::domain::verifactu::factura::FacturaSimplificada;
use crate::application::ports::printer_port::{PrinterError, ThermalPrinter};

/// Comandos ESC/POS comunes
const ESC: u8 = 0x1B;
const GS: u8 = 0x1D;
const LF: u8 = 0x0A;

/// Driver para impresoras térmicas EPSON TM-T88 serie
/// Comunicación vía puerto serie (USB virtual COM o RS-232).
pub struct EpsonTMThermalPrinter {
    port_name: String,
    baud_rate: u32,
}

impl EpsonTMThermalPrinter {
    pub fn new(port_name: &str, baud_rate: u32) -> Self {
        Self {
            port_name: port_name.to_string(),
            baud_rate,
        }
    }

    fn open_port(&self) -> Result<Box<dyn SerialPort>, PrinterError> {
        let port = serialport::new(&self.port_name, self.baud_rate)
            .timeout(Duration::from_secs(5))
            .open()
            .map_err(|e| PrinterError::Port(format!("Cannot open {}: {}", self.port_name, e)))?;
        Ok(port)
    }

    fn write_escpos(&self, data: &[u8]) -> Result<(), PrinterError> {
        let mut port = self.open_port()?;
        port.write_all(data)
            .map_err(|e| PrinterError::Communication(e.to_string()))?;
        port.flush()
            .map_err(|e| PrinterError::Communication(e.to_string()))?;
        Ok(())
    }

    /// Inicializa la impresora (ESC @)
    fn initialize(&self) -> Result<(), PrinterError> {
        self.write_escpos(&[ESC, b'@'])?;
        Ok(())
    }

    /// Feed de líneas
    fn feed(&self, lines: u8) -> Result<(), PrinterError> {
        self.write_escpos(&[ESC, b'd', lines])?;
        Ok(())
    }

    /// Corta el papel (GS V m)
    fn cut_paper(&self) -> Result<(), PrinterError> {
        self.write_escpos(&[GS, b'V', 0x00])?;
        Ok(())
    }

    /// Establece alineación: 0=izquierda, 1=centro, 2=derecha
    fn set_align(&self, align: u8) -> Result<(), PrinterError> {
        self.write_escpos(&[ESC, b'a', align])?;
        Ok(())
    }

    /// Texto en negrita activado/desactivado
    fn set_bold(&self, enable: bool) -> Result<(), PrinterError> {
        self.write_escpos(&[ESC, b'E', enable as u8])?;
        Ok(())
    }

    /// Imprime texto en una línea
    fn print_line(&self, text: &str) -> Result<(), PrinterError> {
        let mut data: Vec<u8> = Vec::new();
        data.extend_from_slice(text.as_bytes());
        data.push(LF);
        self.write_escpos(&data)?;
        Ok(())
    }

    /// Imprime una línea separadora
    fn print_separator(&self) -> Result<(), PrinterError> {
        self.print_line("--------------------------------")?;
        Ok(())
    }
}

impl ThermalPrinter for EpsonTMThermalPrinter {
    fn print_ticket(
        &self,
        factura: &FacturaSimplificada,
        _qr_svg: &str,
    ) -> Result<(), PrinterError> {
        self.initialize()?;

        self.set_align(1)?;
        self.set_bold(true)?;
        self.print_line("VERITEX POS")?;
        self.set_bold(false)?;
        self.print_line(&factura.nombre_emisor)?;
        self.print_line(&format!("NIF: {}", factura.nif_emisor))?;
        self.print_separator()?;

        self.set_align(0)?;
        self.print_line(&format!("Factura: {}", factura.numero_factura))?;
        self.print_line(&format!(
            "Fecha: {}",
            factura.fecha_expedicion.format("%d/%m/%Y %H:%M")
        ))?;

        if let Some(ref nif) = factura.nif_cliente {
            self.print_line(&format!("Cliente NIF: {}", nif))?;
        }

        self.print_separator()?;

        for detalle in &factura.detalle {
            self.print_line(&format!(
                "{} x{}  {:>8.2}€",
                detalle.descripcion,
                detalle.cantidad,
                detalle.precio_unitario_cents as f64 / 100.0,
            ))?;
            self.print_line(&format!(
                "             Importe: {:>8.2}€",
                detalle.importe_cents as f64 / 100.0,
            ))?;
        }

        self.print_separator()?;
        self.set_bold(true)?;
        self.print_line(&format!(
            "Base Imponible:  {:>8.2}€",
            factura.base_imponible_cents as f64 / 100.0
        ))?;
        self.print_line(&format!(
            "IVA ({}%):       {:>8.2}€",
            factura.tipo_iva,
            factura.cuota_iva_cents as f64 / 100.0
        ))?;
        self.print_line(&format!(
            "TOTAL:           {:>8.2}€",
            factura.total_cents as f64 / 100.0
        ))?;
        self.set_bold(false)?;

        self.print_separator()?;
        self.set_align(1)?;
        self.print_line(&format!("Método de pago: {:?}", factura.metodo_pago))?;
        self.print_line("Gracias por su confianza")?;

        self.feed(4)?;
        self.cut_paper()?;

        Ok(())
    }
}
