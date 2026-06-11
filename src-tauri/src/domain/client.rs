use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Client {
    pub id: Uuid,
    pub code: i64,
    pub nif: Option<String>,
    pub name: String,
    pub apellido1: Option<String>,
    pub apellido2: Option<String>,
    pub phone: String,
    pub email: Option<String>,
    pub address: Option<String>,
    pub poblacion: Option<String>,
    pub provincia: Option<String>,
    pub notes: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateClient {
    pub nif: Option<String>,
    pub name: String,
    pub apellido1: Option<String>,
    pub apellido2: Option<String>,
    pub phone: String,
    pub email: Option<String>,
    pub address: Option<String>,
    pub poblacion: Option<String>,
    pub provincia: Option<String>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateClient {
    pub id: Uuid,
    pub nif: Option<String>,
    pub name: Option<String>,
    pub apellido1: Option<String>,
    pub apellido2: Option<String>,
    pub phone: Option<String>,
    pub email: Option<String>,
    pub address: Option<String>,
    pub poblacion: Option<String>,
    pub provincia: Option<String>,
    pub notes: Option<String>,
}
