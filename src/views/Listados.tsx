import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface ServiceOrder {
  id: string;
  numero_recogida: number;
  client_id: string;
  operario: string;
  status: string;
  total_cents: number;
  items: { garment_description: string; quantity: number }[];
  created_at: string;
  delivered_at: string | null;
}

interface Client {
  id: string;
  code: number;
  name: string;
  apellido1: string | null;
  phone: string;
}

type Tab = 'recogidas' | 'entregas' | 'pendientes' | 'clientes';

export default function Listados() {
  const [tab, setTab] = useState<Tab>('recogidas');
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [fechaFiltro, setFechaFiltro] = useState(new Date().toISOString().split('T')[0]);

  const loadData = async () => {
    try {
      const [ordRes, cliRes] = await Promise.all([
        invoke('list_service_orders') as Promise<{ success: boolean; data: ServiceOrder[] }>,
        invoke('list_clients') as Promise<{ success: boolean; data: Client[] }>,
      ]);
      if (ordRes.success) setOrders(ordRes.data);
      if (cliRes.success) setClients(cliRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const today = fechaFiltro;

  const recogidas = orders.filter(o => o.created_at?.startsWith(today));
  const entregas = orders.filter(o => o.delivered_at?.startsWith(today));
  const pendientes = orders.filter(o => o.status !== 'Entregado');

  return (
    <div className="main-content">
      <div className="view-container">
        <div className="view-title">Listados</div>

        <div className="tab-bar">
          <button className={`tab-btn ${tab === 'recogidas' ? 'active' : ''}`} onClick={() => setTab('recogidas')}>
            Recogidas del día
          </button>
          <button className={`tab-btn ${tab === 'entregas' ? 'active' : ''}`} onClick={() => setTab('entregas')}>
            Entregas del día
          </button>
          <button className={`tab-btn ${tab === 'pendientes' ? 'active' : ''}`} onClick={() => setTab('pendientes')}>
            Pendientes Entrega
          </button>
          <button className={`tab-btn ${tab === 'clientes' ? 'active' : ''}`} onClick={() => setTab('clientes')}>
            Listado Clientes
          </button>
        </div>

        {(tab === 'recogidas' || tab === 'entregas') && (
          <div className="filter-bar" style={{ marginTop: '8px' }}>
            <div className="field-group">
              <label>Fecha:</label>
              <input type="date" value={fechaFiltro} onChange={e => setFechaFiltro(e.target.value)} />
            </div>
            <button className="btn-search-filter blue" onClick={loadData}>Actualizar</button>
          </div>
        )}

        <div className="data-table-container" style={{ flex: 1, marginTop: '12px' }}>
          {tab === 'clientes' ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Apellido</th>
                  <th>Teléfono</th>
                </tr>
              </thead>
              <tbody>
                {clients.map(c => (
                  <tr key={c.id}>
                    <td>{c.code}</td>
                    <td>{c.name}</td>
                    <td>{c.apellido1 || ''}</td>
                    <td>{c.phone}</td>
                  </tr>
                ))}
                {clients.length === 0 && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', color: '#999', padding: '20px' }}>Sin clientes</td></tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Recogida</th>
                  <th>Operario</th>
                  <th>Estado</th>
                  <th>Prendas</th>
                  <th>Importe</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {(tab === 'recogidas' ? recogidas : tab === 'entregas' ? entregas : pendientes).map(o => (
                  <tr key={o.id}>
                    <td>{o.numero_recogida}</td>
                    <td>{o.operario}</td>
                    <td>{o.status}</td>
                    <td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td>{(o.total_cents / 100).toFixed(2)} €</td>
                    <td>{o.created_at ? new Date(o.created_at).toLocaleDateString('es-ES') : ''}</td>
                  </tr>
                ))}
                {((tab === 'recogidas' ? recogidas : tab === 'entregas' ? entregas : pendientes).length === 0) && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: '#999', padding: '20px' }}>Sin registros</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="totales-row" style={{ borderTop: '2px solid #a0b8d8', paddingTop: '10px', marginTop: '8px' }}>
          {tab === 'clientes' ? (
            <div className="total-item"><span>Total clientes:</span> <span>{clients.length}</span></div>
          ) : (
            <>
              <div className="total-item">
                <span>Registros:</span>
                <span>{(tab === 'recogidas' ? recogidas : tab === 'entregas' ? entregas : pendientes).length}</span>
              </div>
              <div className="total-item">
                <span>Importe total:</span>
                <span>
                  {((tab === 'recogidas' ? recogidas : tab === 'entregas' ? entregas : pendientes)
                    .reduce((s, o) => s + o.total_cents, 0) / 100).toFixed(2)} €
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
