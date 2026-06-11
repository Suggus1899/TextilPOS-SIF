use chrono::{DateTime, NaiveDate, NaiveTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum OrderStatus {
    Recibido,
    EnProceso,
    Listo,
    Entregado,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServiceOrder {
    pub id: Uuid,
    pub numero_recogida: i64,
    pub client_id: Uuid,
    pub operario: String,
    pub status: OrderStatus,
    pub items: Vec<OrderItem>,
    pub total_cents: i64,
    pub base_imponible_cents: i64,
    pub iva_cents: i64,
    pub notes: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub delivered_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OrderItem {
    pub id: Option<i64>,
    pub garment_description: String,
    pub description: Option<String>,
    pub quantity: i32,
    pub unit_price_cents: i64,
    pub fecha_entrega: Option<NaiveDate>,
    pub hora_entrega: Option<NaiveTime>,
    pub observaciones: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateServiceOrder {
    pub client_id: Uuid,
    pub operario: String,
    pub items: Vec<OrderItem>,
    pub notes: Option<String>,
}
