use serde::{Deserialize, Serialize};
use tauri::State;

use crate::domain::service_order::{CreateServiceOrder, ServiceOrder};
use crate::application::services::order_service::OrderService;
use crate::infrastructure::persistence::sqlite::order_repo::SqliteOrderRepository;

pub struct OrderCommandState {
    pub service: OrderService<SqliteOrderRepository>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct OrderResponse {
    pub success: bool,
    pub data: Option<ServiceOrder>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct OrderListResponse {
    pub success: bool,
    pub data: Vec<ServiceOrder>,
    pub error: Option<String>,
}

#[tauri::command]
pub fn create_service_order(
    state: State<'_, OrderCommandState>,
    input: CreateServiceOrder,
) -> OrderResponse {
    match state.service.create_order(input) {
        Ok(order) => OrderResponse {
            success: true,
            data: Some(order),
            error: None,
        },
        Err(e) => OrderResponse {
            success: false,
            data: None,
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn get_service_order(state: State<'_, OrderCommandState>, id: String) -> OrderResponse {
    let uuid = match uuid::Uuid::parse_str(&id) {
        Ok(u) => u,
        Err(e) => {
            return OrderResponse {
                success: false,
                data: None,
                error: Some(format!("Invalid UUID: {}", e)),
            }
        }
    };

    match state.service.get_order(uuid) {
        Ok(order) => OrderResponse {
            success: true,
            data: Some(order),
            error: None,
        },
        Err(e) => OrderResponse {
            success: false,
            data: None,
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn list_service_orders(state: State<'_, OrderCommandState>) -> OrderListResponse {
    match state.service.list_orders() {
        Ok(orders) => OrderListResponse {
            success: true,
            data: orders,
            error: None,
        },
        Err(e) => OrderListResponse {
            success: false,
            data: vec![],
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn advance_order_status(state: State<'_, OrderCommandState>, id: String) -> OrderResponse {
    let uuid = match uuid::Uuid::parse_str(&id) {
        Ok(u) => u,
        Err(e) => {
            return OrderResponse {
                success: false,
                data: None,
                error: Some(format!("Invalid UUID: {}", e)),
            }
        }
    };

    match state.service.advance_status(uuid) {
        Ok(order) => OrderResponse {
            success: true,
            data: Some(order),
            error: None,
        },
        Err(e) => OrderResponse {
            success: false,
            data: None,
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn find_orders_by_client(state: State<'_, OrderCommandState>, client_id: String) -> OrderListResponse {
    let uuid = match uuid::Uuid::parse_str(&client_id) {
        Ok(u) => u,
        Err(e) => {
            return OrderListResponse {
                success: false,
                data: vec![],
                error: Some(format!("Invalid UUID: {}", e)),
            }
        }
    };

    match state.service.find_by_client(uuid) {
        Ok(orders) => OrderListResponse {
            success: true,
            data: orders,
            error: None,
        },
        Err(e) => OrderListResponse {
            success: false,
            data: vec![],
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn deliver_order(state: State<'_, OrderCommandState>, id: String) -> OrderResponse {
    let uuid = match uuid::Uuid::parse_str(&id) {
        Ok(u) => u,
        Err(e) => {
            return OrderResponse {
                success: false,
                data: None,
                error: Some(format!("Invalid UUID: {}", e)),
            }
        }
    };

    match state.service.deliver_order(uuid) {
        Ok(order) => OrderResponse {
            success: true,
            data: Some(order),
            error: None,
        },
        Err(e) => OrderResponse {
            success: false,
            data: None,
            error: Some(e.to_string()),
        },
    }
}
