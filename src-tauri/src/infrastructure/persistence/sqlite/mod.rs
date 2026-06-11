use rusqlite::Connection;

pub mod client_repo;
pub mod migrations;
pub mod order_repo;
pub mod invoice_repo;

pub fn open_database(path: &str) -> Result<Connection, rusqlite::Error> {
    let conn = Connection::open(path)?;
    conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?;
    Ok(conn)
}
