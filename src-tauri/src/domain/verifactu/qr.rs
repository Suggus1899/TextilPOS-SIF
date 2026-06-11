use fast_qr::qr::QRBuilder;

use super::factura::FacturaSimplificada;

#[derive(Debug, thiserror::Error)]
pub enum QRError {
    #[error("Failed to generate QR code: {0}")]
    GenerationFailed(String),
}

/// Genera los datos del código QR según la especificación VeriFactu.
///
/// La URL de cotejo de la AEAT incluye los parámetros mínimos para validar la factura:
/// - NIF del emisor
/// - Número de factura
/// - Fecha de expedición (ISO 8601)
/// - Importe total
/// - Hash de la cadena
///
/// URL base (entorno real): https://www2.agenciatributaria.gob.es/... (producción)
/// URL base (entorno pruebas): https://prewww2.agenciatributaria.gob.es/... (pruebas)
///
/// Para más información: https://verifactu.agenciatributaria.gob.es
const AEAT_BASE_URL: &str = "https://www2.agenciatributaria.gob.es/verifactu/cotejo";

pub struct QRData {
    pub url: String,
    pub svg: String,
}

pub fn build_verifactu_qr_url(
    factura: &FacturaSimplificada,
    hash_chain: &str,
) -> String {
    let params = format!(
        "?nif={}&num={}&fecha={}&importe={}&hash={}",
        factura.nif_emisor,
        factura.numero_factura,
        factura.fecha_expedicion.format("%Y-%m-%dT%H:%M:%S%.3fZ"),
        factura.total_cents,
        hash_chain,
    );
    format!("{}{}", AEAT_BASE_URL, params)
}

pub fn generate_qr_svg(qr_data: &str) -> Result<String, QRError> {
    let qr_code = QRBuilder::new(qr_data.as_bytes())
        .build()
        .map_err(|e| QRError::GenerationFailed(e.to_string()))?;

    let svg = qr_code.to_str();
    Ok(svg)
}

pub fn generate_verifactu_qr(
    factura: &FacturaSimplificada,
    hash_chain: &str,
) -> Result<QRData, QRError> {
    let url = build_verifactu_qr_url(factura, hash_chain);
    let svg = generate_qr_svg(&url)?;
    Ok(QRData { url, svg })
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
    fn test_url_contains_nif_and_hash() {
        let f = dummy_factura();
        let hash = "a".repeat(64);
        let url = build_verifactu_qr_url(&f, &hash);
        assert!(url.contains("B12345678"));
        assert!(url.contains(&hash));
        assert!(url.starts_with(AEAT_BASE_URL));
    }

    #[test]
    fn test_svg_generation_succeeds() {
        let result = generate_qr_svg("test-data");
        assert!(result.is_ok());
        assert!(result.unwrap().contains("<svg"));
    }
}
