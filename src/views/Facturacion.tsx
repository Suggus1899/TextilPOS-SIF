import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface InvoiceRecord {
  id: string;
  numero_factura: string;
  nif_emisor: string;
  base_imponible_cents: number;
  cuota_iva_cents: number;
  total_cents: number;
  hash_actual: string;
  created_at: string;
}

export default function Facturacion() {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [selected, setSelected] = useState<InvoiceRecord | null>(null);
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');

  const loadInvoices = async () => {
    try {
      const response = await invoke('list_invoices') as { success: boolean; data: InvoiceRecord[] };
      if (response.success) {
        setInvoices(response.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const filtered = invoices.filter(inv => {
    if (fechaDesde && inv.created_at < fechaDesde) return false;
    if (fechaHasta && inv.created_at > fechaHasta + 'T23:59:59') return false;
    return true;
  });

  const totalBase = filtered.reduce((s, i) => s + i.base_imponible_cents, 0);
  const totalIva = filtered.reduce((s, i) => s + i.cuota_iva_cents, 0);
  const totalFacturado = filtered.reduce((s, i) => s + i.total_cents, 0);

  return (
    <div className="main-content">
      <div className="view-container">
        <div className="view-title">Facturación</div>

        <div className="filter-bar">
          <div className="field-group">
            <label>Desde:</label>
            <input type="date" value={fechaDesde} onChange={e => setFechaDesde(e.target.value)} />
          </div>
          <div className="field-group">
            <label>Hasta:</label>
            <input type="date" value={fechaHasta} onChange={e => setFechaHasta(e.target.value)} />
          </div>
          <button className="btn-search-filter blue" onClick={loadInvoices}>Actualizar</button>
        </div>

        <div className="data-table-container" style={{ flex: 1, marginTop: '12px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Nº Factura</th>
                <th>Fecha</th>
                <th>NIF Emisor</th>
                <th>Base Imp.</th>
                <th>IVA</th>
                <th>Total</th>
                <th>Hash</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(inv => (
                <tr
                  key={inv.id}
                  className={selected?.id === inv.id ? 'selected' : ''}
                  onClick={() => setSelected(inv)}
                >
                  <td>{inv.numero_factura}</td>
                  <td>{inv.created_at ? new Date(inv.created_at).toLocaleDateString('es-ES') : ''}</td>
                  <td>{inv.nif_emisor}</td>
                  <td>{(inv.base_imponible_cents / 100).toFixed(2)} €</td>
                  <td>{(inv.cuota_iva_cents / 100).toFixed(2)} €</td>
                  <td>{(inv.total_cents / 100).toFixed(2)} €</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.7rem' }}>{inv.hash_actual.substring(0, 12)}...</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: '#999', padding: '20px' }}>No hay facturas registradas</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Totals bar */}
        <div className="totales-row" style={{ borderTop: '2px solid #a0b8d8', paddingTop: '10px', marginTop: '8px' }}>
          <div className="total-item">
            <span>Facturas:</span> <span>{filtered.length}</span>
          </div>
          <div className="total-item">
            <span>Total Base:</span> <span>{(totalBase / 100).toFixed(2)} €</span>
          </div>
          <div className="total-item">
            <span>Total IVA:</span> <span>{(totalIva / 100).toFixed(2)} €</span>
          </div>
          <div className="total-item">
            <span>Total Facturado:</span> <span style={{ fontSize: '1.1rem', color: '#16a34a' }}>{(totalFacturado / 100).toFixed(2)} €</span>
          </div>
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="detail-panel">
            <strong>Detalle Factura {selected.numero_factura}</strong>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '8px', fontSize: '0.82rem' }}>
              <div><strong>NIF:</strong> {selected.nif_emisor}</div>
              <div><strong>Base:</strong> {(selected.base_imponible_cents / 100).toFixed(2)} €</div>
              <div><strong>IVA:</strong> {(selected.cuota_iva_cents / 100).toFixed(2)} €</div>
              <div><strong>Total:</strong> {(selected.total_cents / 100).toFixed(2)} €</div>
              <div><strong>Fecha:</strong> {new Date(selected.created_at).toLocaleString('es-ES')}</div>
              <div><strong>Hash:</strong> <span style={{ fontFamily: 'monospace', fontSize: '0.7rem' }}>{selected.hash_actual}</span></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
