use uuid::Uuid;

use crate::domain::client::{Client, CreateClient, UpdateClient};

#[derive(Debug, thiserror::Error)]
pub enum ClientRepositoryError {
    #[error("Client not found: {0}")]
    NotFound(Uuid),
    #[error("Database error: {0}")]
    Database(String),
    #[error("Duplicate NIF: {0}")]
    DuplicateNif(String),
}

pub trait ClientRepository {
    fn create(&self, input: CreateClient) -> Result<Client, ClientRepositoryError>;
    fn find_by_id(&self, id: Uuid) -> Result<Client, ClientRepositoryError>;
    fn find_all(&self) -> Result<Vec<Client>, ClientRepositoryError>;
    fn search_by_name(&self, query: &str) -> Result<Vec<Client>, ClientRepositoryError>;
    fn update(&self, input: UpdateClient) -> Result<Client, ClientRepositoryError>;
    fn delete(&self, id: Uuid) -> Result<(), ClientRepositoryError>;
}
