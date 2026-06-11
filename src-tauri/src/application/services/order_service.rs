use uuid::Uuid;

use crate::domain::service_order::{CreateServiceOrder, OrderStatus, ServiceOrder};
use crate::application::ports::order_repository::{OrderRepository, OrderRepositoryError};

pub struct OrderService<R: OrderRepository> {
    repo: R,
}

impl<R: OrderRepository> OrderService<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub fn create_order(&self, input: CreateServiceOrder) -> Result<ServiceOrder, OrderRepositoryError> {
        self.repo.create(input)
    }

    pub fn get_order(&self, id: Uuid) -> Result<ServiceOrder, OrderRepositoryError> {
        self.repo.find_by_id(id)
    }

    pub fn list_orders(&self) -> Result<Vec<ServiceOrder>, OrderRepositoryError> {
        self.repo.find_all()
    }

    pub fn find_by_client(&self, client_id: Uuid) -> Result<Vec<ServiceOrder>, OrderRepositoryError> {
        self.repo.find_by_client(client_id)
    }

    pub fn advance_status(&self, id: Uuid) -> Result<ServiceOrder, OrderRepositoryError> {
        let order = self.repo.find_by_id(id)?;
        let next_status = match order.status {
            OrderStatus::Recibido => OrderStatus::EnProceso,
            OrderStatus::EnProceso => OrderStatus::Listo,
            OrderStatus::Listo => OrderStatus::Entregado,
            OrderStatus::Entregado => return Ok(order),
        };
        self.repo.update_status(id, next_status)
    }

    pub fn deliver_order(&self, id: Uuid) -> Result<ServiceOrder, OrderRepositoryError> {
        self.repo.update_status(id, OrderStatus::Entregado)
    }
}
