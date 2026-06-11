use chrono::{DateTime, Utc};
use rusqlite::{params, Connection, Row};
use std::sync::Mutex;
use uuid::Uuid;

use crate::domain::client::{Client, CreateClient, UpdateClient};
use crate::application::ports::client_repository::{ClientRepository, ClientRepositoryError};

pub struct SqliteClientRepository {
    conn: Mutex<Connection>,
}

impl SqliteClientRepository {
    pub fn new(conn: Connection) -> Self {
        Self { conn: Mutex::new(conn) }
    }

    fn map_row(row: &Row) -> Result<Client, rusqlite::Error> {
        let id_str: String = row.get(0)?;
        let code: i64 = row.get(1)?;
        let nif: Option<String> = row.get(2)?;
        let name: String = row.get(3)?;
        let apellido1: Option<String> = row.get(4)?;
        let apellido2: Option<String> = row.get(5)?;
        let phone: String = row.get(6)?;
        let email: Option<String> = row.get(7)?;
        let address: Option<String> = row.get(8)?;
        let poblacion: Option<String> = row.get(9)?;
        let provincia: Option<String> = row.get(10)?;
        let notes: Option<String> = row.get(11)?;
        let created_at_str: String = row.get(12)?;
        let updated_at_str: String = row.get(13)?;

        let uuid = Uuid::parse_str(&id_str).unwrap_or_default();
        let created_at = DateTime::parse_from_rfc3339(&created_at_str)
            .map(|dt| dt.with_timezone(&Utc))
            .unwrap_or_else(|_| Utc::now());
        let updated_at = DateTime::parse_from_rfc3339(&updated_at_str)
            .map(|dt| dt.with_timezone(&Utc))
            .unwrap_or_else(|_| Utc::now());

        Ok(Client {
            id: uuid,
            code,
            nif,
            name,
            apellido1,
            apellido2,
            phone,
            email,
            address,
            poblacion,
            provincia,
            notes,
            created_at,
            updated_at,
        })
    }

    const SELECT_COLS: &'static str =
        "id, COALESCE(code, 0), nif, name, COALESCE(apellido1,''), COALESCE(apellido2,''), phone, email, address, COALESCE(poblacion,''), COALESCE(provincia,''), notes, created_at, updated_at";

    fn next_code(conn: &Connection) -> Result<i64, ClientRepositoryError> {
        conn.execute(
            "UPDATE sequences SET value = value + 1 WHERE name = 'client_code'",
            [],
        )
        .map_err(|e| ClientRepositoryError::Database(e.to_string()))?;

        let code: i64 = conn
            .query_row(
                "SELECT value FROM sequences WHERE name = 'client_code'",
                [],
                |row| row.get(0),
            )
            .map_err(|e| ClientRepositoryError::Database(e.to_string()))?;
        Ok(code)
    }
}

impl ClientRepository for SqliteClientRepository {
    fn create(&self, input: CreateClient) -> Result<Client, ClientRepositoryError> {
        let conn = self.conn.lock().unwrap();
        let id = Uuid::new_v4();
        let now = Utc::now().to_rfc3339();

        if let Some(ref nif) = input.nif {
            if !nif.is_empty() {
                let exists: bool = conn
                    .query_row(
                        "SELECT COUNT(*) > 0 FROM clients WHERE nif = ?1",
                        params![nif],
                        |row| row.get(0),
                    )
                    .unwrap_or(false);
                if exists {
                    return Err(ClientRepositoryError::DuplicateNif(nif.clone()));
                }
            }
        }

        let code = Self::next_code(&conn)?;

        conn.execute(
            "INSERT INTO clients (id, code, nif, name, apellido1, apellido2, phone, email, address, poblacion, provincia, notes, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)",
            params![
                id.to_string(),
                code,
                input.nif,
                input.name,
                input.apellido1,
                input.apellido2,
                input.phone,
                input.email,
                input.address,
                input.poblacion,
                input.provincia,
                input.notes,
                now,
                now,
            ],
        )
        .map_err(|e| ClientRepositoryError::Database(e.to_string()))?;

        Ok(Client {
            id,
            code,
            nif: input.nif,
            name: input.name,
            apellido1: input.apellido1,
            apellido2: input.apellido2,
            phone: input.phone,
            email: input.email,
            address: input.address,
            poblacion: input.poblacion,
            provincia: input.provincia,
            notes: input.notes,
            created_at: Utc::now(),
            updated_at: Utc::now(),
        })
    }

    fn find_by_id(&self, id: Uuid) -> Result<Client, ClientRepositoryError> {
        let conn = self.conn.lock().unwrap();
        let sql = format!(
            "SELECT {} FROM clients WHERE id = ?1",
            Self::SELECT_COLS
        );
        conn.query_row(&sql, params![id.to_string()], Self::map_row)
            .map_err(|_| ClientRepositoryError::NotFound(id))
    }

    fn find_all(&self) -> Result<Vec<Client>, ClientRepositoryError> {
        let conn = self.conn.lock().unwrap();
        let sql = format!(
            "SELECT {} FROM clients ORDER BY code ASC",
            Self::SELECT_COLS
        );
        let mut stmt = conn.prepare(&sql)
            .map_err(|e| ClientRepositoryError::Database(e.to_string()))?;

        let rows = stmt.query_map([], Self::map_row)
            .map_err(|e| ClientRepositoryError::Database(e.to_string()))?;

        let mut clients = Vec::new();
        for row in rows {
            clients.push(row.map_err(|e| ClientRepositoryError::Database(e.to_string()))?);
        }
        Ok(clients)
    }

    fn search_by_name(&self, query: &str) -> Result<Vec<Client>, ClientRepositoryError> {
        let pattern = format!("%{}%", query);
        let conn = self.conn.lock().unwrap();
        let sql = format!(
            "SELECT {} FROM clients WHERE name LIKE ?1 OR COALESCE(apellido1,'') LIKE ?1 OR COALESCE(apellido2,'') LIKE ?1 OR phone LIKE ?1 OR CAST(COALESCE(code,0) AS TEXT) LIKE ?1 ORDER BY code ASC",
            Self::SELECT_COLS
        );
        let mut stmt = conn.prepare(&sql)
            .map_err(|e| ClientRepositoryError::Database(e.to_string()))?;

        let rows = stmt.query_map(params![pattern], Self::map_row)
            .map_err(|e| ClientRepositoryError::Database(e.to_string()))?;

        let mut clients = Vec::new();
        for row in rows {
            clients.push(row.map_err(|e| ClientRepositoryError::Database(e.to_string()))?);
        }
        Ok(clients)
    }

    fn update(&self, input: UpdateClient) -> Result<Client, ClientRepositoryError> {
        let existing = self.find_by_id(input.id)?;
        let name = input.name.unwrap_or(existing.name);
        let phone = input.phone.unwrap_or(existing.phone);
        let nif = input.nif.or(existing.nif);
        let apellido1 = input.apellido1.or(existing.apellido1);
        let apellido2 = input.apellido2.or(existing.apellido2);
        let email = input.email.or(existing.email);
        let address = input.address.or(existing.address);
        let poblacion = input.poblacion.or(existing.poblacion);
        let provincia = input.provincia.or(existing.provincia);
        let notes = input.notes.or(existing.notes);
        let now = Utc::now().to_rfc3339();

        {
            let conn = self.conn.lock().unwrap();
            conn.execute(
                "UPDATE clients SET nif=?1, name=?2, apellido1=?3, apellido2=?4, phone=?5, email=?6, address=?7, poblacion=?8, provincia=?9, notes=?10, updated_at=?11
                 WHERE id=?12",
                params![nif, name, apellido1, apellido2, phone, email, address, poblacion, provincia, notes, now, input.id.to_string()],
            )
            .map_err(|e| ClientRepositoryError::Database(e.to_string()))?;
        }

        self.find_by_id(input.id)
    }

    fn delete(&self, id: Uuid) -> Result<(), ClientRepositoryError> {
        let conn = self.conn.lock().unwrap();
        let affected = conn
            .execute(
                "DELETE FROM clients WHERE id = ?1",
                params![id.to_string()],
            )
            .map_err(|e| ClientRepositoryError::Database(e.to_string()))?;

        if affected == 0 {
            return Err(ClientRepositoryError::NotFound(id));
        }
        Ok(())
    }
}
