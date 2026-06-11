use sha2::{Digest, Sha256};

use super::factura::FacturaSimplificada;

#[derive(Debug, thiserror::Error)]
pub enum HashChainError {
    #[error("Hash length mismatch: expected {expected}, got {actual}")]
    InvalidHashLength { expected: usize, actual: usize },
    #[error("Empty previous hash provided for non-first invoice")]
    EmptyPreviousHash,
    #[error("Previous invoice reference missing")]
    MissingPreviousInvoice,
}

/// Calcula el hash SHA-256 encadenado según VeriFactu:
/// H_n = SHA256( H_{n-1} || datos_factura_n )
///
/// La primera factura usa una cadena vacía o un hash semilla definido por el sistema.
pub fn compute_chained_hash(
    factura: &FacturaSimplificada,
    previous_hash: &str,
) -> Result<String, HashChainError> {
    if previous_hash.is_empty() {
        return Err(HashChainError::EmptyPreviousHash);
    }
    validate_hash(previous_hash)?;

    let canonical = factura.canonical_string(previous_hash);
    let mut hasher = Sha256::new();
    hasher.update(canonical.as_bytes());
    let result = hasher.finalize();
    Ok(hex::encode(result))
}

/// Calcula el hash para la primera factura de la cadena (semilla).
pub fn compute_seed_hash(factura: &FacturaSimplificada) -> String {
    let canonical = factura.canonical_string("");
    let mut hasher = Sha256::new();
    hasher.update(canonical.as_bytes());
    let result = hasher.finalize();
    hex::encode(result)
}

/// Valida que un hash tenga el formato esperado (64 caracteres hex).
pub fn validate_hash(hash: &str) -> Result<(), HashChainError> {
    let expected = 64;
    if hash.len() != expected {
        return Err(HashChainError::InvalidHashLength {
            expected,
            actual: hash.len(),
        });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use chrono::Utc;
    use uuid::Uuid;

    use super::*;
    use crate::domain::verifactu::factura::{DetalleFactura, FacturaSimplificada, MetodoPago};

    fn dummy_factura() -> FacturaSimplificada {
        FacturaSimplificada {
            id: Uuid::new_v4(),
            nif_emisor: "B12345678".to_string(),
            nombre_emisor: "VeriTex Textil S.L.".to_string(),
            nif_cliente: Some("12345678Z".to_string()),
            numero_factura: "VF-2026-00001".to_string(),
            fecha_expedicion: Utc::now(),
            fecha_operacion: Utc::now(),
            tipo_factura: "F1".to_string(),
            detalle: vec![DetalleFactura {
                descripcion: "Lavado y planchado de camisas (x3)".to_string(),
                cantidad: 3,
                precio_unitario_cents: 500,
                importe_cents: 1500,
            }],
            base_imponible_cents: 1500,
            tipo_iva: 21.0,
            cuota_iva_cents: 315,
            total_cents: 1815,
            metodo_pago: MetodoPago::Efectivo,
            factura_rectificada: None,
        }
    }

    #[test]
    fn test_seed_hash_is_64_chars() {
        let f = dummy_factura();
        let hash = compute_seed_hash(&f);
        assert_eq!(hash.len(), 64);
    }

    #[test]
    fn test_chained_hash_produces_different_hash() {
        let f = dummy_factura();
        let seed = compute_seed_hash(&f);
        let chained = compute_chained_hash(&f, &seed).unwrap();
        assert_eq!(chained.len(), 64);
        assert_ne!(chained, seed);
    }

    #[test]
    fn test_chained_hash_requires_non_empty_previous() {
        let f = dummy_factura();
        let result = compute_chained_hash(&f, "");
        assert!(result.is_err());
    }

    #[test]
    fn test_chained_hash_rejects_invalid_previous() {
        let f = dummy_factura();
        let result = compute_chained_hash(&f, "abc");
        assert!(result.is_err());
    }
}
