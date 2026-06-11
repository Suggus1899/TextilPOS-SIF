// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod application;
mod commands;
mod domain;
mod infrastructure;

use std::sync::Mutex;
use tauri::Manager;

use commands::client_commands::ClientCommandState;
use commands::order_commands::OrderCommandState;
use commands::printing_commands::PrintingCommandState;
use commands::config_commands::ConfigCommandState;

use infrastructure::persistence::sqlite::client_repo::SqliteClientRepository;
use infrastructure::persistence::sqlite::order_repo::SqliteOrderRepository;
use infrastructure::persistence::sqlite::invoice_repo::SqliteInvoiceRepository;
use infrastructure::persistence::sqlite::{migrations, open_database};
use infrastructure::printing::mock::{MockThermalPrinter, MockLabelPrinter};

use application::services::client_service::ClientService;
use application::services::order_service::OrderService;
use application::services::printing_service::PrintingService;

fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "veritex_pos=info".into()),
        )
        .init();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let app_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to resolve app data directory");
            std::fs::create_dir_all(&app_dir)
                .expect("Failed to create app data directory");

            let db_path_str = app_dir
                .join("veritex.db")
                .to_str()
                .expect("Invalid database path")
                .to_string();

            // Run migrations on one connection
            let mig_conn = open_database(&db_path_str)
                .expect("Failed to open SQLite database for migration");
            migrations::run_migrations(&mig_conn)
                .expect("Failed to run database migrations");
            drop(mig_conn);

            // Open separate connections for each repository (WAL mode allows this)
            let client_conn = open_database(&db_path_str)
                .expect("Failed to open SQLite database for client repo");
            let order_conn = open_database(&db_path_str)
                .expect("Failed to open SQLite database for order repo");
            let invoice_conn = open_database(&db_path_str)
                .expect("Failed to open SQLite database for invoice repo");

            let client_repo = SqliteClientRepository::new(client_conn);
            let order_repo = SqliteOrderRepository::new(order_conn);
            let invoice_repo = std::sync::Arc::new(SqliteInvoiceRepository::new(invoice_conn));

            app.manage(ClientCommandState {
                service: ClientService::new(client_repo),
            });
            app.manage(OrderCommandState {
                service: OrderService::new(order_repo),
            });

            // Mock printers (no hardware connected)
            let epson = MockThermalPrinter::new();
            let brother = MockLabelPrinter::new();

            app.manage(PrintingCommandState {
                service: Mutex::new(PrintingService::new(epson, brother, invoice_repo)),
            });

            // Shared connection for config, invoice listing, and garment commands
            let config_conn = open_database(&db_path_str)
                .expect("Failed to open SQLite database for config");
            app.manage(ConfigCommandState {
                conn: Mutex::new(config_conn),
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::client_commands::create_client,
            commands::client_commands::get_client,
            commands::client_commands::list_clients,
            commands::client_commands::search_clients,
            commands::client_commands::update_client,
            commands::client_commands::delete_client,
            commands::order_commands::create_service_order,
            commands::order_commands::get_service_order,
            commands::order_commands::list_service_orders,
            commands::order_commands::advance_order_status,
            commands::order_commands::find_orders_by_client,
            commands::order_commands::deliver_order,
            commands::printing_commands::print_fiscal_ticket,
            commands::printing_commands::print_service_label,
            commands::config_commands::get_company_config,
            commands::config_commands::update_company_config,
            commands::invoice_commands::list_invoices,
            commands::garment_commands::list_garment_types,
            commands::garment_commands::create_garment_type,
            commands::garment_commands::update_garment_type,
            commands::garment_commands::delete_garment_type,
        ])
        .run(tauri::generate_context!())
        .expect("Error while running VeriTex POS");
}
