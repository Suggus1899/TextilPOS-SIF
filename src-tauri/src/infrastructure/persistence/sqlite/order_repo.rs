use chrono::{DateTime, NaiveDate, NaiveTime, Utc};
use rusqlite::{params, Connection};
use std::sync::Mutex;
use uuid::Uuid;

use crate::domain::service_order::{CreateServiceOrder, OrderItem, OrderStatus, ServiceOrder};
use crate::application::ports::order_repository::{OrderRepository, OrderRepositoryError};

pub struct SqliteOrderRepository {
    conn: Mutex<Connection>,
}

impl SqliteOrderRepository {
    pub fn new(conn: Connection) -> Self {
        Self { conn: Mutex::new(conn) }
    }

    fn next_recogida(conn: &Connection) -> Result<i64, OrderRepositoryError> {
        conn.execute(
            "UPDATE sequences SET value = value + 1 WHERE name = 'recogida_number'",
            [],
        )
        .map_err(|e| OrderRepositoryError::Database(e.to_string()))?;

        let num: i64 = conn
            .query_row(
                "SELECT value FROM sequences WHERE name = 'recogida_number'",
                [],
                |row| row.get(0),
            )
            .map_err(|e| OrderRepositoryError::Database(e.to_string()))?;
        Ok(num)
    }
}

impl OrderRepository for SqliteOrderRepository {
    fn create(&self, input: CreateServiceOrder) -> Result<ServiceOrder, OrderRepositoryError> {
        let conn = self.conn.lock().unwrap();
        let id = Uuid::new_v4();
        let now = Utc::now().to_rfc3339();
        let total_cents: i64 = input
            .items
            .iter()
            .map(|i| i.unit_price_cents * i.quantity as i64)
            .sum();
        let base_imponible_cents = (total_cents as f64 / 1.21).round() as i64;
        let iva_cents = total_cents - base_imponible_cents;
        let status_str = "Recibido";
        let numero_recogida = Self::next_recogida(&conn)?;

        conn.execute(
            "INSERT INTO service_orders (id, client_id, status, total_cents, base_imponible_cents, iva_cents, notes, created_at, updated_at, numero_recogida, operario)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
            params![
                id.to_string(),
                input.client_id.to_string(),
                status_str,
                total_cents,
                base_imponible_cents,
                iva_cents,
                input.notes,
                now,
                now,
                numero_recogida,
                input.operario,
            ],
        )
        .map_err(|e| OrderRepositoryError::Database(e.to_string()))?;

        for item in &input.items {
            conn.execute(
                "INSERT INTO order_items (order_id, garment_type_id, garment_description, quantity, unit_price_cents, description, fecha_entrega, hora_entrega, observaciones)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
                params![
                    id.to_string(),
                    Uuid::new_v4().to_string(),
                    item.garment_description,
                    item.quantity,
                    item.unit_price_cents,
                    item.description,
                    item.fecha_entrega.map(|d| d.to_string()),
                    item.hora_entrega.map(|t| t.format("%H:%M").to_string()),
                    item.observaciones,
                ],
            )
            .map_err(|e| OrderRepositoryError::Database(e.to_string()))?;
        }

        Ok(ServiceOrder {
            id,
            numero_recogida,
            client_id: input.client_id,
            operario: input.operario,
            status: OrderStatus::Recibido,
            items: input.items,
            total_cents,
            base_imponible_cents,
            iva_cents,
            notes: input.notes,
            created_at: Utc::now(),
            updated_at: Utc::now(),
            delivered_at: None,
        })
    }

    fn find_by_id(&self, id: Uuid) -> Result<ServiceOrder, OrderRepositoryError> {
        let id_str = id.to_string();
        let conn = self.conn.lock().unwrap();

        let (client_id, status, total_cents, base_imponible_cents, iva_cents, notes, created_at, updated_at, delivered_at, numero_recogida, operario): (
            String, String, i64, i64, i64, Option<String>, String, String, Option<String>, i64, String,
        ) = conn
            .query_row(
                "SELECT client_id, status, total_cents, COALESCE(base_imponible_cents,0), COALESCE(iva_cents,0), notes, created_at, updated_at, delivered_at, COALESCE(numero_recogida,0), COALESCE(operario,'Operario 01')
                 FROM service_orders WHERE id = ?1",
                params![id_str],
                |row| {
                    Ok((
                        row.get::<_, String>(0)?,
                        row.get::<_, String>(1)?,
                        row.get::<_, i64>(2)?,
                        row.get::<_, i64>(3)?,
                        row.get::<_, i64>(4)?,
                        row.get::<_, Option<String>>(5)?,
                        row.get::<_, String>(6)?,
                        row.get::<_, String>(7)?,
                        row.get::<_, Option<String>>(8)?,
                        row.get::<_, i64>(9)?,
                        row.get::<_, String>(10)?,
                    ))
                },
            )
            .map_err(|_| OrderRepositoryError::NotFound(id))?;

        let status = match status.as_str() {
            "Recibido" => OrderStatus::Recibido,
            "EnProceso" => OrderStatus::EnProceso,
            "Listo" => OrderStatus::Listo,
            "Entregado" => OrderStatus::Entregado,
            _ => return Err(OrderRepositoryError::Database("Invalid status".into())),
        };

        let mut stmt = conn
            .prepare(
                "SELECT id, COALESCE(garment_description,''), quantity, unit_price_cents, description, fecha_entrega, hora_entrega, observaciones
                 FROM order_items WHERE order_id = ?1",
            )
            .map_err(|e| OrderRepositoryError::Database(e.to_string()))?;

        let items: Vec<OrderItem> = stmt
            .query_map(params![id_str], |row| {
                let item_id: i64 = row.get(0)?;
                let garment_description: String = row.get(1)?;
                let quantity: i32 = row.get(2)?;
                let unit_price_cents: i64 = row.get(3)?;
                let description: Option<String> = row.get(4)?;
                let fecha_str: Option<String> = row.get(5)?;
                let hora_str: Option<String> = row.get(6)?;
                let observaciones: Option<String> = row.get(7)?;

                let fecha_entrega = fecha_str.and_then(|s| NaiveDate::parse_from_str(&s, "%Y-%m-%d").ok());
                let hora_entrega = hora_str.and_then(|s| NaiveTime::parse_from_str(&s, "%H:%M").ok());

                Ok(OrderItem {
                    id: Some(item_id),
                    garment_description,
                    description,
                    quantity,
                    unit_price_cents,
                    fecha_entrega,
                    hora_entrega,
                    observaciones,
                })
            })
            .map_err(|e| OrderRepositoryError::Database(e.to_string()))?
            .filter_map(|r| r.ok())
            .collect();

        let parse_dt = |s: String| -> Result<DateTime<Utc>, OrderRepositoryError> {
            DateTime::parse_from_rfc3339(&s)
                .map(|dt| dt.with_timezone(&Utc))
                .map_err(|e| OrderRepositoryError::Database(e.to_string()))
        };

        Ok(ServiceOrder {
            id,
            numero_recogida,
            client_id: Uuid::parse_str(&client_id)
                .map_err(|e| OrderRepositoryError::Database(e.to_string()))?,
            operario,
            status,
            items,
            total_cents,
            base_imponible_cents,
            iva_cents,
            notes,
            created_at: parse_dt(created_at)?,
            updated_at: parse_dt(updated_at)?,
            delivered_at: delivered_at.map(|s| parse_dt(s)).transpose()?,
        })
    }

    fn find_by_client(&self, client_id: Uuid) -> Result<Vec<ServiceOrder>, OrderRepositoryError> {
        let client_str = client_id.to_string();

        let ids: Vec<Uuid> = {
            let conn = self.conn.lock().unwrap();
            let mut stmt = conn
                .prepare(
                    "SELECT id FROM service_orders WHERE client_id = ?1 ORDER BY created_at DESC",
                )
                .map_err(|e| OrderRepositoryError::Database(e.to_string()))?;

            let rows = stmt.query_map(params![client_str], |row| {
                let s: String = row.get(0)?;
                Ok(Uuid::parse_str(&s).unwrap())
            })
            .map_err(|e| OrderRepositoryError::Database(e.to_string()))?;

            let res: Vec<Uuid> = rows.filter_map(|r| r.ok()).collect();
            res
        };

        ids.into_iter().map(|id| self.find_by_id(id)).collect()
    }

    fn find_all(&self) -> Result<Vec<ServiceOrder>, OrderRepositoryError> {
        let ids: Vec<Uuid> = {
            let conn = self.conn.lock().unwrap();
            let mut stmt = conn
                .prepare("SELECT id FROM service_orders ORDER BY created_at DESC")
                .map_err(|e| OrderRepositoryError::Database(e.to_string()))?;

            let rows = stmt.query_map([], |row| {
                let s: String = row.get(0)?;
                Ok(Uuid::parse_str(&s).unwrap())
            })
            .map_err(|e| OrderRepositoryError::Database(e.to_string()))?;

            let res: Vec<Uuid> = rows.filter_map(|r| r.ok()).collect();
            res
        };

        ids.into_iter().map(|id| self.find_by_id(id)).collect()
    }

    fn update_status(
        &self,
        id: Uuid,
        status: OrderStatus,
    ) -> Result<ServiceOrder, OrderRepositoryError> {
        let status_str = match status {
            OrderStatus::Recibido => "Recibido",
            OrderStatus::EnProceso => "EnProceso",
            OrderStatus::Listo => "Listo",
            OrderStatus::Entregado => "Entregado",
        };
        let now = Utc::now().to_rfc3339();
        let delivered = if status == OrderStatus::Entregado {
            Some(now.clone())
        } else {
            None
        };

        {
            let conn = self.conn.lock().unwrap();
            conn.execute(
                "UPDATE service_orders SET status=?1, updated_at=?2, delivered_at=?3 WHERE id=?4",
                params![status_str, now, delivered, id.to_string()],
            )
            .map_err(|e| OrderRepositoryError::Database(e.to_string()))?;
        }

        self.find_by_id(id)
    }
}
