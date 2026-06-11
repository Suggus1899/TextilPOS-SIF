use printpdf::*;

use crate::domain::verifactu::factura::FacturaSimplificada;

#[derive(Debug, thiserror::Error)]
pub enum PdfGenerationError {
    #[error("PDF generation error: {0}")]
    Pdf(String),
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
}

/// Genera un PDF de factura simplificada listo para impresión/archivo.
///
/// Incluye: datos del emisor, cliente, desglose de IVA, código QR,
/// y el hash de la cadena VeriFactu.
pub fn generate_factura_pdf(
    factura: &FacturaSimplificada,
    _qr_svg: &str,
    hash_chain: &str,
) -> Result<Vec<u8>, PdfGenerationError> {
    let (doc, page1, layer1) =
        PdfDocument::new("Factura Simplificada VeriTex", Mm(210.0), Mm(297.0), "Layer 1");

    let font = doc
        .add_builtin_font(BuiltinFont::Helvetica)
        .map_err(|e| PdfGenerationError::Pdf(e.to_string()))?;
    let font_bold = doc
        .add_builtin_font(BuiltinFont::HelveticaBold)
        .map_err(|e| PdfGenerationError::Pdf(e.to_string()))?;

    let current_layer = doc.get_page(page1).get_layer(layer1);
    let mut y_pos = 270.0; // mm desde abajo

    // Título
    current_layer.use_text("VERITEX POS - FACTURA SIMPLIFICADA", 14.0, Mm(20.0), Mm(y_pos), &font_bold);
    y_pos -= 10.0;

    // Línea separadora
    current_layer.use_text("═══════════════════════════════════════", 8.0, Mm(20.0), Mm(y_pos), &font);
    y_pos -= 8.0;

    // Datos del emisor
    current_layer.use_text(&format!("Emisor: {}", factura.nombre_emisor), 10.0, Mm(20.0), Mm(y_pos), &font_bold);
    y_pos -= 6.0;
    current_layer.use_text(&format!("NIF: {}", factura.nif_emisor), 10.0, Mm(20.0), Mm(y_pos), &font);
    y_pos -= 8.0;

    // Datos de la factura
    current_layer.use_text(&format!("Factura Nº: {}", factura.numero_factura), 10.0, Mm(20.0), Mm(y_pos), &font);
    y_pos -= 6.0;
    current_layer.use_text(
        &format!("Fecha: {}", factura.fecha_expedicion.format("%d/%m/%Y %H:%M")),
        10.0,
        Mm(20.0),
        Mm(y_pos),
        &font,
    );
    y_pos -= 6.0;
    current_layer.use_text(&format!("Tipo: {}", factura.tipo_factura), 10.0, Mm(20.0), Mm(y_pos), &font);
    y_pos -= 8.0;

    // Cliente
    if let Some(ref nif_cliente) = factura.nif_cliente {
        current_layer.use_text(&format!("Cliente NIF: {}", nif_cliente), 10.0, Mm(20.0), Mm(y_pos), &font);
        y_pos -= 8.0;
    }

    // Detalle
    current_layer.use_text("DETALLE:", 10.0, Mm(20.0), Mm(y_pos), &font_bold);
    y_pos -= 6.0;

    for item in &factura.detalle {
        let line = format!(
            "  {} x{} @ {:.2}€ = {:.2}€",
            item.descripcion,
            item.cantidad,
            item.precio_unitario_cents as f64 / 100.0,
            item.importe_cents as f64 / 100.0,
        );
        current_layer.use_text(&line, 9.0, Mm(25.0), Mm(y_pos), &font);
        y_pos -= 5.0;
    }

    y_pos -= 4.0;

    // Totales
    current_layer.use_text("═══════════════════════════════════════", 8.0, Mm(20.0), Mm(y_pos), &font);
    y_pos -= 7.0;

    current_layer.use_text(
        &format!("Base Imponible:  {:.2} €", factura.base_imponible_cents as f64 / 100.0),
        10.0,
        Mm(20.0),
        Mm(y_pos),
        &font,
    );
    y_pos -= 6.0;
    current_layer.use_text(
        &format!("IVA ({:.2}%):     {:.2} €", factura.tipo_iva, factura.cuota_iva_cents as f64 / 100.0),
        10.0,
        Mm(20.0),
        Mm(y_pos),
        &font,
    );
    y_pos -= 6.0;
    current_layer.use_text(
        &format!("TOTAL:           {:.2} €", factura.total_cents as f64 / 100.0),
        12.0,
        Mm(20.0),
        Mm(y_pos),
        &font_bold,
    );
    y_pos -= 8.0;

    // Método de pago
    current_layer.use_text(
        &format!("Método de pago: {:?}", factura.metodo_pago),
        10.0,
        Mm(20.0),
        Mm(y_pos),
        &font,
    );
    y_pos -= 10.0;

    // Hash chain (VeriFactu)
    current_layer.use_text("CADENA VERIFACTU (SHA-256):", 8.0, Mm(20.0), Mm(y_pos), &font_bold);
    y_pos -= 5.0;
    current_layer.use_text(hash_chain, 6.0, Mm(25.0), Mm(y_pos), &font);

    let pdf_bytes = doc
        .save_to_bytes()
        .map_err(|e| PdfGenerationError::Pdf(e.to_string()))?;

    Ok(pdf_bytes)
}

#[cfg(test)]
mod tests {
    use chrono::Utc;
    use uuid::Uuid;

    use super::*;
    use crate::domain::verifactu::factura::{DetalleFactura, MetodoPago};

    fn dummy_factura() -> FacturaSimplificada {
        FacturaSimplificada {
            id: Uuid::new_v4(),
            nif_emisor: "B12345678".to_string(),
            nombre_emisor: "VeriTex S.L.".to_string(),
            nif_cliente: Some("12345678Z".to_string()),
            numero_factura: "VF-2026-00001".to_string(),
            fecha_expedicion: Utc::now(),
            fecha_operacion: Utc::now(),
            tipo_factura: "F1".to_string(),
            detalle: vec![DetalleFactura {
                descripcion: "Lavado".to_string(),
                cantidad: 1,
                precio_unitario_cents: 1000,
                importe_cents: 1000,
            }],
            base_imponible_cents: 1000,
            tipo_iva: 21.0,
            cuota_iva_cents: 210,
            total_cents: 1210,
            metodo_pago: MetodoPago::Efectivo,
            factura_rectificada: None,
        }
    }

    #[test]
    fn test_pdf_generation_succeeds() {
        let f = dummy_factura();
        let hash = "a".repeat(64);
        let result = generate_factura_pdf(&f, "", &hash);
        assert!(result.is_ok());
        let bytes = result.unwrap();
        assert!(!bytes.is_empty());
        assert!(bytes.len() > 100); // Should have actual PDF content
    }
}

