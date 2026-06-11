use serde::{Deserialize, Serialize};
use tauri::State;

use crate::domain::client::{Client, CreateClient, UpdateClient};
use crate::application::services::client_service::ClientService;
use crate::infrastructure::persistence::sqlite::client_repo::SqliteClientRepository;

pub struct ClientCommandState {
    pub service: ClientService<SqliteClientRepository>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ClientResponse {
    pub success: bool,
    pub data: Option<Client>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ClientListResponse {
    pub success: bool,
    pub data: Vec<Client>,
    pub error: Option<String>,
}

#[tauri::command]
pub fn create_client(
    state: State<'_, ClientCommandState>,
    input: CreateClient,
) -> ClientResponse {
    match state.service.register_client(input) {
        Ok(client) => ClientResponse {
            success: true,
            data: Some(client),
            error: None,
        },
        Err(e) => ClientResponse {
            success: false,
            data: None,
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn get_client(state: State<'_, ClientCommandState>, id: String) -> ClientResponse {
    let uuid = match uuid::Uuid::parse_str(&id) {
        Ok(u) => u,
        Err(e) => {
            return ClientResponse {
                success: false,
                data: None,
                error: Some(format!("Invalid UUID: {}", e)),
            }
        }
    };

    match state.service.get_client(uuid) {
        Ok(client) => ClientResponse {
            success: true,
            data: Some(client),
            error: None,
        },
        Err(e) => ClientResponse {
            success: false,
            data: None,
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn list_clients(state: State<'_, ClientCommandState>) -> ClientListResponse {
    match state.service.list_clients() {
        Ok(clients) => ClientListResponse {
            success: true,
            data: clients,
            error: None,
        },
        Err(e) => ClientListResponse {
            success: false,
            data: vec![],
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn search_clients(
    state: State<'_, ClientCommandState>,
    query: String,
) -> ClientListResponse {
    match state.service.search_clients(&query) {
        Ok(clients) => ClientListResponse {
            success: true,
            data: clients,
            error: None,
        },
        Err(e) => ClientListResponse {
            success: false,
            data: vec![],
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn update_client(
    state: State<'_, ClientCommandState>,
    input: UpdateClient,
) -> ClientResponse {
    match state.service.update_client(input) {
        Ok(client) => ClientResponse {
            success: true,
            data: Some(client),
            error: None,
        },
        Err(e) => ClientResponse {
            success: false,
            data: None,
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn delete_client(state: State<'_, ClientCommandState>, id: String) -> ClientResponse {
    let uuid = match uuid::Uuid::parse_str(&id) {
        Ok(u) => u,
        Err(e) => {
            return ClientResponse {
                success: false,
                data: None,
                error: Some(format!("Invalid UUID: {}", e)),
            }
        }
    };

    match state.service.delete_client(uuid) {
        Ok(_) => ClientResponse {
            success: true,
            data: None,
            error: None,
        },
        Err(e) => ClientResponse {
            success: false,
            data: None,
            error: Some(e.to_string()),
        },
    }
}
