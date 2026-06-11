use rusqlite::Connection;

#[derive(Debug, thiserror::Error)]
pub enum MigrationError {
    #[error("Failed to run migration: {0}")]
    Sqlite(#[from] rusqlite::Error),
}

const MIGRATIONS: &[&str] = &[
    // v1: Tabla de clientes
    r#"
    CREATE TABLE IF NOT EXISTS clients (
        id TEXT PRIMARY KEY NOT NULL,
        nif TEXT UNIQUE,
        name TEXT NOT NULL,
        phone TEXT NOT NULL DEFAULT '',
        email TEXT,
        address TEXT,
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    "#,
    // v2: Tipos de prenda
    r#"
    CREATE TABLE IF NOT EXISTS garment_types (
        id TEXT PRIMARY KEY NOT NULL,
        category TEXT NOT NULL,
        name TEXT NOT NULL,
        base_price_cents INTEGER NOT NULL DEFAULT 0,
        description TEXT
    );
    "#,
    // v3: Órdenes de servicio
    r#"
    CREATE TABLE IF NOT EXISTS service_orders (
        id TEXT PRIMARY KEY NOT NULL,
        client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'Recibido'
            CHECK (status IN ('Recibido','EnProceso','Listo','Entregado')),
        total_cents INTEGER NOT NULL DEFAULT 0,
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        delivered_at TEXT
    );
    "#,
    // v4: Items de cada orden
    r#"
    CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id TEXT NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
        garment_type_id TEXT NOT NULL REFERENCES garment_types(id),
        quantity INTEGER NOT NULL DEFAULT 1,
        unit_price_cents INTEGER NOT NULL DEFAULT 0,
        description TEXT
    );
    "#,
    // v5: Cadena de facturación VeriFactu (hash chain)
    r#"
    CREATE TABLE IF NOT EXISTS verifactu_chain (
        id TEXT PRIMARY KEY NOT NULL,
        numero_factura TEXT NOT NULL UNIQUE,
        nif_emisor TEXT NOT NULL,
        base_imponible_cents INTEGER NOT NULL,
        cuota_iva_cents INTEGER NOT NULL,
        total_cents INTEGER NOT NULL,
        hash_anterior TEXT NOT NULL DEFAULT '',
        hash_actual TEXT NOT NULL,
        xml_verifactu TEXT NOT NULL,
        qr_url TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    "#,
    // v6: Añadir campos extendidos a clientes (code numérico, apellidos, ubicación)
    r#"
    ALTER TABLE clients ADD COLUMN code INTEGER;
    "#,
    r#"
    ALTER TABLE clients ADD COLUMN apellido1 TEXT DEFAULT '';
    "#,
    r#"
    ALTER TABLE clients ADD COLUMN apellido2 TEXT DEFAULT '';
    "#,
    r#"
    ALTER TABLE clients ADD COLUMN poblacion TEXT DEFAULT '';
    "#,
    r#"
    ALTER TABLE clients ADD COLUMN provincia TEXT DEFAULT '';
    "#,
    // v11: Crear secuencia para código de cliente
    r#"
    CREATE TABLE IF NOT EXISTS sequences (
        name TEXT PRIMARY KEY NOT NULL,
        value INTEGER NOT NULL DEFAULT 0
    );
    INSERT OR IGNORE INTO sequences (name, value) VALUES ('client_code', 0);
    INSERT OR IGNORE INTO sequences (name, value) VALUES ('recogida_number', 0);
    "#,
    // v12: Añadir campos a service_orders
    r#"
    ALTER TABLE service_orders ADD COLUMN numero_recogida INTEGER NOT NULL DEFAULT 0;
    "#,
    r#"
    ALTER TABLE service_orders ADD COLUMN operario TEXT NOT NULL DEFAULT 'Operario 01';
    "#,
    r#"
    ALTER TABLE service_orders ADD COLUMN base_imponible_cents INTEGER NOT NULL DEFAULT 0;
    "#,
    r#"
    ALTER TABLE service_orders ADD COLUMN iva_cents INTEGER NOT NULL DEFAULT 0;
    "#,
    // v16: Actualizar order_items con nuevos campos
    r#"
    ALTER TABLE order_items ADD COLUMN garment_description TEXT NOT NULL DEFAULT '';
    "#,
    r#"
    ALTER TABLE order_items ADD COLUMN fecha_entrega TEXT;
    "#,
    r#"
    ALTER TABLE order_items ADD COLUMN hora_entrega TEXT;
    "#,
    r#"
    ALTER TABLE order_items ADD COLUMN observaciones TEXT;
    "#,
    // v20: Asignar códigos numéricos a clientes existentes sin code
    r#"
    UPDATE clients SET code = (
        SELECT COUNT(*) FROM clients c2 WHERE c2.rowid <= clients.rowid
    ) WHERE code IS NULL;
    UPDATE sequences SET value = (SELECT COALESCE(MAX(code), 0) FROM clients) WHERE name = 'client_code';
    "#,
    // v21: Tabla de configuración de empresa
    r#"
    CREATE TABLE IF NOT EXISTS company_config (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL DEFAULT ''
    );
    INSERT OR IGNORE INTO company_config (key, value) VALUES ('razon_social', 'Tintorería Laredo S.L.');
    INSERT OR IGNORE INTO company_config (key, value) VALUES ('nif', 'B12345678');
    INSERT OR IGNORE INTO company_config (key, value) VALUES ('direccion', '');
    INSERT OR IGNORE INTO company_config (key, value) VALUES ('poblacion', 'Laredo');
    INSERT OR IGNORE INTO company_config (key, value) VALUES ('provincia', 'Cantabria');
    INSERT OR IGNORE INTO company_config (key, value) VALUES ('cp', '39770');
    INSERT OR IGNORE INTO company_config (key, value) VALUES ('telefono', '');
    INSERT OR IGNORE INTO company_config (key, value) VALUES ('email', '');
    "#,
];

pub fn run_migrations(conn: &Connection) -> Result<(), MigrationError> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS _migrations (
            version INTEGER PRIMARY KEY,
            applied_at TEXT NOT NULL DEFAULT (datetime('now'))
        );",
    )?;

    let current_version: i32 = conn
        .query_row("SELECT COALESCE(MAX(version), 0) FROM _migrations", [], |row| {
            row.get(0)
        })
        .unwrap_or(0);

    for (i, migration) in MIGRATIONS.iter().enumerate() {
        let version = (i + 1) as i32;
        if version > current_version {
            conn.execute_batch(migration)?;
            conn.execute(
                "INSERT INTO _migrations (version) VALUES (?1)",
                rusqlite::params![version],
            )?;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_migrations_run_cleanly() {
        let conn = Connection::open_in_memory().unwrap();
        run_migrations(&conn).unwrap();

        let tables: Vec<String> = conn
            .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
            .unwrap()
            .query_map([], |row| row.get(0))
            .unwrap()
            .filter_map(|r| r.ok())
            .collect();

        assert!(tables.contains(&"clients".to_string()));
        assert!(tables.contains(&"service_orders".to_string()));
        assert!(tables.contains(&"order_items".to_string()));
        assert!(tables.contains(&"verifactu_chain".to_string()));
    }
}
