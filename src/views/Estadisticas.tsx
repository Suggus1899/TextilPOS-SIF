import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface ServiceOrder {
  id: string;
  numero_recogida: number;
  client_id: string;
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
}

type Periodo = 'hoy' | 'semana' | 'mes' | 'anio';

function startOfPeriod(p: Periodo): Date {
  const now = new Date();
  switch (p) {
    case 'hoy': return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case 'semana': { const d = new Date(now); d.setDate(d.getDate() - d.getDay() + 1); d.setHours(0,0,0,0); return d; }
    case 'mes': return new Date(now.getFullYear(), now.getMonth(), 1);
    case 'anio': return new Date(now.getFullYear(), 0, 1);
  }
}

export default function Estadisticas() {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [periodo, setPeriodo] = useState<Periodo>('mes');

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

  const start = startOfPeriod(periodo);
  const filtered = orders.filter(o => new Date(o.created_at) >= start);
  const entregadas = filtered.filter(o => o.status === 'Entregado');
  const pendientes = orders.filter(o => o.status !== 'Entregado');
  const facturacion = filtered.reduce((s, o) => s + o.total_cents, 0);

  const statusCounts: Record<string, number> = {};
  orders.forEach(o => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; });

  // Top 5 clients by number of orders
  const clientOrderCount: Record<string, number> = {};
  orders.forEach(o => { clientOrderCount[o.client_id] = (clientOrderCount[o.client_id] || 0) + 1; });
  const topClients = Object.entries(clientOrderCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([clientId, count]) => {
      const client = clients.find(c => c.id === clientId);
      return { name: client ? `${client.name} ${client.apellido1 || ''}`.trim() : clientId.substring(0, 8), count };
    });

  const periodoLabel: Record<Periodo, string> = { hoy: 'Hoy', semana: 'Esta Semana', mes: 'Este Mes', anio: 'Este Año' };

  return (
    <div className="main-content">
      <div className="view-container">
        <div className="view-title">Estadísticas</div>

        <div className="filter-bar" style={{ justifyContent: 'center' }}>
          {(['hoy', 'semana', 'mes', 'anio'] as Periodo[]).map(p => (
            <button
              key={p}
              className={`tab-btn ${periodo === p ? 'active' : ''}`}
              onClick={() => setPeriodo(p)}
            >
              {periodoLabel[p]}
            </button>
          ))}
        </div>

        {/* KPI Cards */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-value">{filtered.length}</div>
            <div className="kpi-label">Recogidas</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-value">{entregadas.length}</div>
            <div className="kpi-label">Entregas</div>
          </div>
          <div className="kpi-card kpi-warning">
            <div className="kpi-value">{pendientes.length}</div>
            <div className="kpi-label">Pendientes</div>
          </div>
          <div className="kpi-card kpi-success">
            <div className="kpi-value">{(facturacion / 100).toFixed(2)} €</div>
            <div className="kpi-label">Facturación</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-value">{clients.length}</div>
            <div className="kpi-label">Clientes</div>
          </div>
        </div>

        {/* Status breakdown + Top clients side by side */}
        <div style={{ display: 'flex', gap: '16px', marginTop: '16px', flex: 1, minHeight: 0 }}>
          <div style={{ flex: 1 }}>
            <h3 style={{ color: '#1a4fa0', fontSize: '0.95rem', marginBottom: '8px' }}>Resumen por Estado</h3>
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr><th>Estado</th><th>Cantidad</th></tr>
                </thead>
                <tbody>
                  {['Recibido', 'EnProceso', 'Listo', 'Entregado'].map(st => (
                    <tr key={st}>
                      <td>{st}</td>
                      <td>{statusCounts[st] || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <h3 style={{ color: '#1a4fa0', fontSize: '0.95rem', marginBottom: '8px' }}>Top 5 Clientes</h3>
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr><th>#</th><th>Cliente</th><th>Recogidas</th></tr>
                </thead>
                <tbody>
                  {topClients.map((tc, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>{tc.name}</td>
                      <td>{tc.count}</td>
                    </tr>
                  ))}
                  {topClients.length === 0 && (
                    <tr><td colSpan={3} style={{ textAlign: 'center', color: '#999', padding: '20px' }}>Sin datos</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
