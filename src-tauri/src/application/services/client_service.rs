use uuid::Uuid;

use crate::domain::client::{Client, CreateClient, UpdateClient};
use crate::application::ports::client_repository::{ClientRepository, ClientRepositoryError};

pub struct ClientService<R: ClientRepository> {
    repo: R,
}

impl<R: ClientRepository> ClientService<R> {
    pub fn new(repo: R) -> Self {
        Self { repo }
    }

    pub fn register_client(&self, input: CreateClient) -> Result<Client, ClientRepositoryError> {
        self.repo.create(input)
    }

    pub fn get_client(&self, id: Uuid) -> Result<Client, ClientRepositoryError> {
        self.repo.find_by_id(id)
    }

    pub fn list_clients(&self) -> Result<Vec<Client>, ClientRepositoryError> {
        self.repo.find_all()
    }

    pub fn search_clients(&self, query: &str) -> Result<Vec<Client>, ClientRepositoryError> {
        if query.trim().is_empty() {
            return self.repo.find_all();
        }
        self.repo.search_by_name(query)
    }

    pub fn update_client(&self, input: UpdateClient) -> Result<Client, ClientRepositoryError> {
        self.repo.update(input)
    }

    pub fn delete_client(&self, id: Uuid) -> Result<(), ClientRepositoryError> {
        self.repo.delete(id)
    }
}
