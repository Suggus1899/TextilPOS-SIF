import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useNavigate } from 'react-router-dom';

interface Client {
  id: string;
  code: number;
  name: string;
  apellido1: string | null;
  apellido2: string | null;
  phone: string;
  address: string | null;
}

interface ServiceOrder {
  id: string;
  numero_recogida: number;
  client_id: string;
  status: string;
  total_cents: number;
  items: { garment_description: string; quantity: number }[];
  created_at: string;
}

export default function EntregarPrendas() {
  const navigate = useNavigate();
  const [searchMode, setSearchMode] = useState<'recogida' | 'telefono' | 'apellidos'>('telefono');
  const [searchValue, setSearchValue] = useState('');
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<ServiceOrder | null>(null);

  const handleSearch = async () => {
    if (!searchValue.trim()) return;

    try {
      const response = await invoke('search_clients', { query: searchValue }) as { success: boolean; data: Client[] };
      if (response.success) {
        setClients(response.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelectClient = async (client: Client) => {
    setSelectedClient(client);
    try {
      const response = await invoke('find_orders_by_client', { clientId: client.id }) as { success: boolean; data: ServiceOrder[] };
      if (response.success) {
        setOrders(response.data.filter((o: ServiceOrder) => o.status !== 'Entregado'));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    switch (e.key) {
      case 'F1':
        e.preventDefault();
        setSearchMode('recogida');
        break;
      case 'F2':
        e.preventDefault();
        setSearchMode('telefono');
        break;
      case 'F3':
        e.preventDefault();
        setSearchMode('apellidos');
        break;
      case 'F4':
        e.preventDefault();
        navigate('/');
        break;
      case 'Enter':
        e.preventDefault();
        handleSearch();
        break;
      case 'Escape':
        e.preventDefault();
        navigate('/');
        break;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValue, navigate]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="main-content">
      <div className="view-container">
        <div className="view-title">Entregar Prendas</div>

        {/* Search box */}
        <div className="search-container" style={{ maxWidth: 800 }}>
          <p className="search-title">
            Introduzca el dato a buscar y seleccione por qué concepto quiere buscarlo:
          </p>
          <div className="search-input-row">
            <span style={{ color: '#999', marginLeft: 4, marginRight: 4 }}>🔍</span>
            <input
              value={searchValue}
              onChange={e => setSearchValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSearch(); }}
              placeholder=""
              autoFocus
              style={{ flex: 1 }}
            />
          </div>
          <div className="search-buttons" style={{ gap: 12, marginTop: 12 }}>
            <button
              className="btn-search-filter blue"
              onClick={() => { setSearchMode('recogida'); handleSearch(); }}
              style={{ padding: '12px 20px', fontSize: '0.9rem', opacity: searchMode === 'recogida' ? 1 : 0.85 }}
            >
              🗒️ Recogida Nº
            </button>
            <button
              className="btn-search-filter blue"
              onClick={() => { setSearchMode('telefono'); handleSearch(); }}
              style={{ padding: '12px 20px', fontSize: '0.9rem', opacity: searchMode === 'telefono' ? 1 : 0.85 }}
            >
              📞 F2 Teléfono
            </button>
            <button
              className="btn-search-filter blue"
              onClick={() => { setSearchMode('apellidos'); handleSearch(); }}
              style={{ padding: '12px 20px', fontSize: '0.9rem', opacity: searchMode === 'apellidos' ? 1 : 0.85 }}
            >
              👤 F3 Apellidos
            </button>
            <button className="btn-search-filter red"
              onClick={() => navigate('/')}
              style={{ padding: '12px 20px', fontSize: '0.9rem' }}
            >
              ✕ F4 Cancelar
            </button>
          </div>
        </div>

        {/* Clients table */}
        <div className="data-table-container" style={{ maxHeight: '180px', marginTop: '10px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Codigo</th>
                <th>Nombre</th>
                <th>Apellido1</th>
                <th>Apellido2</th>
                <th>Teléfono</th>
                <th>Direction</th>
              </tr>
            </thead>
            <tbody>
              {clients.map(client => (
                <tr
                  key={client.id}
                  className={selectedClient?.id === client.id ? 'selected' : ''}
                  onClick={() => handleSelectClient(client)}
                >
                  <td>{client.code}</td>
                  <td>{client.name}</td>
                  <td>{client.apellido1 || ''}</td>
                  <td>{client.apellido2 || ''}</td>
                  <td>{client.phone}</td>
                  <td>{client.address || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Orders table */}
        <div className="data-table-container" style={{ maxHeight: '180px', marginTop: '10px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Recogida</th>
                <th>Fecha</th>
                <th>Pendientes Entrega</th>
                <th>Pendientes Entrega</th>
                <th>Importe</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr
                  key={order.id}
                  className={selectedOrder?.id === order.id ? 'selected' : ''}
                  onClick={() => setSelectedOrder(order)}
                  onDoubleClick={() => navigate(`/entregar/detalle/${order.id}`)}
                >
                  <td>{order.numero_recogida}</td>
                  <td>{new Date(order.created_at).toLocaleDateString('es-ES')}</td>
                  <td>{order.items.length}</td>
                  <td>{order.items.length}</td>
                  <td>{(order.total_cents / 100).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
