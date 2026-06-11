use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum MetodoPago {
    Efectivo,
    Tarjeta,
    Transferencia,
    Otro(String),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DetalleFactura {
    pub descripcion: String,
    pub cantidad: u32,
    pub precio_unitario_cents: i64,
    pub importe_cents: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FacturaSimplificada {
    pub id: Uuid,
    /// NIF del emisor (obligatorio)
    pub nif_emisor: String,
    /// Nombre o razón social del emisor
    pub nombre_emisor: String,
    /// NIF del cliente (opcional en simplificada, obligatorio si > 400€)
    pub nif_cliente: Option<String>,
    /// Número único de factura (serie + número correlativo)
    pub numero_factura: String,
    /// Fecha de expedición
    pub fecha_expedicion: DateTime<Utc>,
    /// Fecha de la operación (por defecto la misma que expedición)
    pub fecha_operacion: DateTime<Utc>,
    /// Tipo de factura (F1 = factura simplificada)
    pub tipo_factura: String,
    /// Descripción de las operaciones
    pub detalle: Vec<DetalleFactura>,
    /// Base imponible en céntimos de euro
    pub base_imponible_cents: i64,
    /// Tipo de IVA aplicado (ej. 21.00)
    pub tipo_iva: f64,
    /// Cuota de IVA en céntimos
    pub cuota_iva_cents: i64,
    /// Contraprestación total en céntimos (base + IVA)
    pub total_cents: i64,
    /// Método de pago
    pub metodo_pago: MetodoPago,
    /// Referencia a la factura que rectifica (solo sustitutivas/rectificativas)
    pub factura_rectificada: Option<String>,
}

impl FacturaSimplificada {
    /// Prepara la cadena canónica para el cálculo del hash encadenado.
    /// Formato: NIF|numFactura|fechaExpedicion|baseImponible|total|cuotaIVA|hashAnterior
    pub fn canonical_string(&self, previous_hash: &str) -> String {
        format!(
            "{}|{}|{}|{}|{}|{}|{}",
            self.nif_emisor,
            self.numero_factura,
            self.fecha_expedicion.format("%Y-%m-%dT%H:%M:%S%.3fZ"),
            self.base_imponible_cents,
            self.total_cents,
            self.cuota_iva_cents,
            previous_hash,
        )
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FacturaConHash {
    pub factura: FacturaSimplificada,
    pub hash_chain: String,
    pub qr_data: String,
    pub xml_verifactu: String,
}
