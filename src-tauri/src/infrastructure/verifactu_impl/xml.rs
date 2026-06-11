use quick_xml::Writer;
use quick_xml::events::{BytesDecl, BytesEnd, BytesStart, BytesText, Event};

use crate::domain::verifactu::factura::FacturaSimplificada;

#[derive(Debug, thiserror::Error)]
pub enum XmlGenerationError {
    #[error("XML writer error: {0}")]
    Writer(#[from] quick_xml::Error),
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
    #[error("UTF-8 conversion error: {0}")]
    Utf8(#[from] std::string::FromUtf8Error),
}

/// Genera el XML de factura simplificada según el esquema VeriFactu.
///
/// Esquema basado en la especificación técnica VeriFactu v1.0 de la AEAT.
/// Namespace: https://www2.agenciatributaria.gob.es/static_files/Schemas/VeriFactu/verifactu-simplificada.xsd
pub fn generate_verifactu_xml(
    factura: &FacturaSimplificada,
    hash_chain: &str,
    previous_hash: &str,
) -> Result<String, XmlGenerationError> {
    let mut writer = Writer::new_with_indent(Vec::new(), b' ', 2);

    writer.write_event(Event::Decl(BytesDecl::new("1.0", Some("UTF-8"), None)))?;

    let root = BytesStart::new("FacturaSimplificada")
        .with_attributes(vec![
            ("xmlns", "https://www2.agenciatributaria.gob.es/verifactu"),
            ("xmlns:xsi", "http://www.w3.org/2001/XMLSchema-instance"),
        ]);
    writer.write_event(Event::Start(root))?;

    // Cabecera
    write_text_element(&mut writer, "NIFEmisor", &factura.nif_emisor)?;
    write_text_element(&mut writer, "NombreEmisor", &factura.nombre_emisor)?;
    write_text_element(&mut writer, "NumeroFactura", &factura.numero_factura)?;
    write_text_element(
        &mut writer,
        "FechaExpedicion",
        &factura.fecha_expedicion.format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string(),
    )?;
    write_text_element(
        &mut writer,
        "FechaOperacion",
        &factura.fecha_operacion.format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string(),
    )?;
    write_text_element(&mut writer, "TipoFactura", &factura.tipo_factura)?;

    if let Some(ref nif) = factura.nif_cliente {
        write_text_element(&mut writer, "NIFCliente", nif)?;
    }

    // Detalle de operaciones
    let detalle_start = BytesStart::new("DetalleOperaciones");
    writer.write_event(Event::Start(detalle_start))?;

    for item in &factura.detalle {
        let item_start = BytesStart::new("LineaDetalle");
        writer.write_event(Event::Start(item_start))?;

        write_text_element(&mut writer, "Descripcion", &item.descripcion)?;
        write_text_element(
            &mut writer,
            "Cantidad",
            &item.cantidad.to_string(),
        )?;
        write_text_element(
            &mut writer,
            "PrecioUnitario",
            &format!("{:.2}", item.precio_unitario_cents as f64 / 100.0),
        )?;
        write_text_element(
            &mut writer,
            "Importe",
            &format!("{:.2}", item.importe_cents as f64 / 100.0),
        )?;

        writer.write_event(Event::End(BytesEnd::new("LineaDetalle")))?;
    }

    writer.write_event(Event::End(BytesEnd::new("DetalleOperaciones")))?;

    // Totales
    write_text_element(
        &mut writer,
        "BaseImponible",
        &format!("{:.2}", factura.base_imponible_cents as f64 / 100.0),
    )?;
    write_text_element(
        &mut writer,
        "TipoIVA",
        &format!("{:.2}", factura.tipo_iva),
    )?;
    write_text_element(
        &mut writer,
        "CuotaIVA",
        &format!("{:.2}", factura.cuota_iva_cents as f64 / 100.0),
    )?;
    write_text_element(
        &mut writer,
        "Total",
        &format!("{:.2}", factura.total_cents as f64 / 100.0),
    )?;
    write_text_element(
        &mut writer,
        "MetodoPago",
        &format!("{:?}", factura.metodo_pago),
    )?;

    // Hash chain
    write_text_element(&mut writer, "HashAnterior", previous_hash)?;
    write_text_element(&mut writer, "HashActual", hash_chain)?;

    writer.write_event(Event::End(BytesEnd::new("FacturaSimplificada")))?;

    let result = String::from_utf8(writer.into_inner())?;

    Ok(result)
}

fn write_text_element(
    writer: &mut Writer<Vec<u8>>,
    name: &str,
    value: &str,
) -> Result<(), quick_xml::Error> {
    writer.write_event(Event::Start(BytesStart::new(name)))?;
    writer.write_event(Event::Text(BytesText::new(value)))?;
    writer.write_event(Event::End(BytesEnd::new(name)))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use chrono::Utc;
    use uuid::Uuid;

    use super::*;
    use crate::domain::verifactu::factura::{DetalleFactura, MetodoPago};

    fn dummy_factura() -> FacturaSimplificada {
        FacturaSimplificada {
            id: Uuid::new_v4(),
            nif_emisor: "B12345678".to_string(),
            nombre_emisor: "VeriTex S.L.".to_string(),
            nif_cliente: Some("12345678Z".to_string()),
            numero_factura: "VF-2026-00001".to_string(),
            fecha_expedicion: Utc::now(),
            fecha_operacion: Utc::now(),
            tipo_factura: "F1".to_string(),
            detalle: vec![DetalleFactura {
                descripcion: "Lavado".to_string(),
                cantidad: 1,
                precio_unitario_cents: 1000,
                importe_cents: 1000,
            }],
            base_imponible_cents: 1000,
            tipo_iva: 21.0,
            cuota_iva_cents: 210,
            total_cents: 1210,
            metodo_pago: MetodoPago::Efectivo,
            factura_rectificada: None,
        }
    }

    #[test]
    fn test_xml_generation_contains_required_fields() {
        let f = dummy_factura();
        let hash = "a".repeat(64);
        let xml = generate_verifactu_xml(&f, &hash, "").unwrap();
        assert!(xml.contains("<NIFEmisor>B12345678</NIFEmisor>"));
        assert!(xml.contains("<Total>12.10</Total>"));
        assert!(xml.contains("<HashActual>"));
        assert!(xml.contains(&hash));
    }
}
