use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GarmentType {
    pub id: Uuid,
    pub category: String,
    pub name: String,
    pub base_price_cents: i64,
    pub description: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateGarmentType {
    pub category: String,
    pub name: String,
    pub base_price_cents: i64,
    pub description: Option<String>,
}
