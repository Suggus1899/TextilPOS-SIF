use uuid::Uuid;

use crate::domain::service_order::{CreateServiceOrder, OrderStatus, ServiceOrder};

#[derive(Debug, thiserror::Error)]
pub enum OrderRepositoryError {
    #[error("Order not found: {0}")]
    NotFound(Uuid),
    #[error("Database error: {0}")]
    Database(String),
}

pub trait OrderRepository {
    fn create(&self, input: CreateServiceOrder) -> Result<ServiceOrder, OrderRepositoryError>;
    fn find_by_id(&self, id: Uuid) -> Result<ServiceOrder, OrderRepositoryError>;
    fn find_by_client(&self, client_id: Uuid) -> Result<Vec<ServiceOrder>, OrderRepositoryError>;
    fn find_all(&self) -> Result<Vec<ServiceOrder>, OrderRepositoryError>;
    fn update_status(&self, id: Uuid, status: OrderStatus) -> Result<ServiceOrder, OrderRepositoryError>;
}
