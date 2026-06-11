use super::factura::FacturaSimplificada;
use quick_xml::events::{BytesEnd, BytesStart, BytesText, Event};
use quick_xml::Writer;
use std::io::Cursor;

pub fn generate_verifactu_xml(factura: &FacturaSimplificada, hash: &str, last_hash: &str) -> String {
    let mut writer = Writer::new(Cursor::new(Vec::new()));

    // VeriFactu Root
    let mut root = BytesStart::new("RegistroAltaFactura");
    root.push_attribute(("xmlns", "https://www2.agenciatributaria.gob.es/static_files/common/internet/dep/aplicaciones/es/aeat/tike/cont/ws/RegistroAltaOAnulacionFactura.xsd"));
    writer.write_event(Event::Start(root)).unwrap();

    // Cabecera
    writer.write_event(Event::Start(BytesStart::new("Cabecera"))).unwrap();
    write_element(&mut writer, "ObligadoEmision", &factura.nif_emisor);
    writer.write_event(Event::End(BytesEnd::new("Cabecera"))).unwrap();

    // RegistroFactura
    writer.write_event(Event::Start(BytesStart::new("RegistroFactura"))).unwrap();
    
    // RegistroAlta
    writer.write_event(Event::Start(BytesStart::new("RegistroAlta"))).unwrap();
    
    // IDFactura
    writer.write_event(Event::Start(BytesStart::new("IDFactura"))).unwrap();
    write_element(&mut writer, "IDEmisorFactura", &factura.nif_emisor);
    write_element(&mut writer, "NumSerieFactura", &factura.numero_factura);
    write_element(&mut writer, "FechaExpedicionFactura", &factura.fecha_expedicion.format("%d-%m-%Y").to_string());
    writer.write_event(Event::End(BytesEnd::new("IDFactura"))).unwrap();

    // Cuota Total e Importe
    write_element(&mut writer, "TipoFactura", "F2"); // F2 is Factura Simplificada en VeriFactu
    write_element(&mut writer, "CuotaTotal", &format!("{:.2}", factura.cuota_iva_cents as f64 / 100.0));
    write_element(&mut writer, "ImporteTotal", &format!("{:.2}", factura.total_cents as f64 / 100.0));
    
    // Huella (Hash)
    writer.write_event(Event::Start(BytesStart::new("Huella"))).unwrap();
    write_element(&mut writer, "HashActual", hash);
    if !last_hash.is_empty() {
        write_element(&mut writer, "HashAnterior", last_hash);
    }
    writer.write_event(Event::End(BytesEnd::new("Huella"))).unwrap();

    writer.write_event(Event::End(BytesEnd::new("RegistroAlta"))).unwrap();
    writer.write_event(Event::End(BytesEnd::new("RegistroFactura"))).unwrap();
    writer.write_event(Event::End(BytesEnd::new("RegistroAltaFactura"))).unwrap();

    let result = writer.into_inner().into_inner();
    String::from_utf8(result).unwrap_or_default()
}

fn write_element(writer: &mut Writer<Cursor<Vec<u8>>>, name: &str, content: &str) {
    writer.write_event(Event::Start(BytesStart::new(name))).unwrap();
    writer.write_event(Event::Text(BytesText::new(content))).unwrap();
    writer.write_event(Event::End(BytesEnd::new(name))).unwrap();
}
