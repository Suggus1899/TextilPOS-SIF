import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useNavigate, useLocation } from 'react-router-dom';

interface Client {
  id: string;
  code: number;
  name: string;
  apellido1: string | null;
  apellido2: string | null;
  phone: string;
  address: string | null;
}

export default function BuscarCliente() {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = (location.state as { returnTo?: string })?.returnTo || '/';

  const [searchMode, setSearchMode] = useState<'recogida' | 'telefono' | 'apellidos'>('telefono');
  const [searchValue, setSearchValue] = useState('');
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [notFound, setNotFound] = useState(false);

  const handleSearch = async () => {
    if (!searchValue.trim()) return;
    setNotFound(false);

    try {
      const response: { success: boolean; data: Client[]; error?: string } = await invoke('search_clients', { query: searchValue });
      if (response.success) {
        setClients(response.data);
        if (response.data.length === 0) {
          setNotFound(true);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelect = (client: Client) => {
    setSelectedClient(client);
  };

  const handleConfirm = () => {
    if (selectedClient) {
      navigate(returnTo, { state: { selectedClient } });
    }
  };

  const handleNuevo = () => {
    navigate('/clientes', { state: { mode: 'new', returnTo } });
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
        handleNuevo();
        break;
      case 'F5':
        e.preventDefault();
        navigate(returnTo);
        break;
      case 'Enter':
        if (selectedClient) {
          e.preventDefault();
          handleConfirm();
        } else {
          e.preventDefault();
          handleSearch();
        }
        break;
      case 'Escape':
        e.preventDefault();
        navigate(returnTo);
        break;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValue, selectedClient, returnTo, navigate]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="main-content">
      <div className="view-container">
        <div className="view-title">Buscar Cliente</div>

        <div className="search-container">
          <p className="search-title">
            Introduzca el Teléfono, Apellido o Ticket para localizar al cliente
          </p>
          <div className="search-input-row">
            <input
              value={searchValue}
              onChange={e => setSearchValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); handleSearch(); } }}
              placeholder={
                searchMode === 'recogida' ? 'Nº Recogida...' :
                searchMode === 'telefono' ? 'Teléfono...' : 'Apellidos...'
              }
              autoFocus
            />
          </div>
          <div className="search-buttons">
            <button
              className="btn-search-filter blue"
              onClick={() => setSearchMode('recogida')}
              style={{ opacity: searchMode === 'recogida' ? 1 : 0.7 }}
            >
              F1 Recogida
            </button>
            <button
              className="btn-search-filter blue"
              onClick={() => setSearchMode('telefono')}
              style={{ opacity: searchMode === 'telefono' ? 1 : 0.7 }}
            >
              F2 Teléfono
            </button>
            <button
              className="btn-search-filter blue"
              onClick={() => setSearchMode('apellidos')}
              style={{ opacity: searchMode === 'apellidos' ? 1 : 0.7 }}
            >
              F3 Apellidos
            </button>
            <button className="btn-search-filter green" onClick={handleNuevo}>
              F4 Nuevo
            </button>
            <button className="btn-search-filter red" onClick={() => navigate(returnTo)}>
              F5 Cancelar
            </button>
          </div>
        </div>

        {/* Results table */}
        <div className="data-table-container" style={{ marginTop: '12px', maxHeight: '300px' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>Apellido1</th>
                <th>Apellido2</th>
                <th>Teléfono</th>
                <th>Dirección</th>
              </tr>
            </thead>
            <tbody>
              {clients.map(client => (
                <tr
                  key={client.id}
                  className={selectedClient?.id === client.id ? 'selected' : ''}
                  onClick={() => handleSelect(client)}
                  onDoubleClick={() => { handleSelect(client); handleConfirm(); }}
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

        {selectedClient && (
          <div className="footer-btn-row" style={{ marginTop: '12px' }}>
            <button className="btn-footer green" onClick={handleConfirm}>
              Seleccionar
            </button>
          </div>
        )}

        {/* Not found modal */}
        {notFound && (
          <div className="modal-overlay" onClick={() => setNotFound(false)}>
            <div className="modal-box" onClick={e => e.stopPropagation()}>
              <h3>No se ha encontrado el cliente</h3>
              <div style={{ textAlign: 'center', marginTop: '16px' }}>
                <button className="btn-footer blue" onClick={() => setNotFound(false)}>
                  Aceptar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
