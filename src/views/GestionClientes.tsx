import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useNavigate, useLocation } from 'react-router-dom';

interface Client {
  id: string;
  code: number;
  nif: string | null;
  name: string;
  apellido1: string | null;
  apellido2: string | null;
  phone: string;
  email: string | null;
  address: string | null;
  poblacion: string | null;
  provincia: string | null;
  notes: string | null;
}

interface ClientForm {
  nif: string;
  name: string;
  apellido1: string;
  apellido2: string;
  phone: string;
  movil: string;
  email: string;
  address: string;
  poblacion: string;
  provincia: string;
  cp: string;
  empresa: string;
  tarifa: string;
  descuento: string;
  iban: string;
  idioma: string;
  cumpleanos: string;
  tipo_doc: string;
  notes: string;
}

const emptyForm: ClientForm = {
  nif: '', name: '', apellido1: '', apellido2: '',
  phone: '', movil: '', email: '', address: '', poblacion: '',
  provincia: '', cp: '', empresa: '', tarifa: '0', descuento: '0',
  iban: '', idioma: 'ES', cumpleanos: '', tipo_doc: 'DNI', notes: ''
};

export default function GestionClientes() {
  const navigate = useNavigate();
  const location = useLocation();
  const stateMode = (location.state as { mode?: string })?.mode;
  const returnTo = (location.state as { returnTo?: string })?.returnTo;

  const [mode, setMode] = useState<'list' | 'new' | 'edit'>( stateMode === 'new' ? 'new' : 'list');
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [form, setForm] = useState<ClientForm>(emptyForm);
  const [searchQuery, setSearchQuery] = useState('');

  const loadClients = async () => {
    try {
      const response: { success: boolean; data: Client[] } = await invoke('list_clients');
      if (response.success) {
        setClients(response.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearch = async () => {
    try {
      const response: { success: boolean; data: Client[] } = await invoke('search_clients', { query: searchQuery });
      if (response.success) {
        setClients(response.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  const handleNew = () => {
    setMode('new');
    setForm(emptyForm);
    setSelectedClient(null);
  };

  const handleEdit = () => {
    if (selectedClient) {
      setMode('edit');
      setForm({
        nif: selectedClient.nif || '',
        name: selectedClient.name,
        apellido1: selectedClient.apellido1 || '',
        apellido2: selectedClient.apellido2 || '',
        phone: selectedClient.phone,
        movil: '',
        email: selectedClient.email || '',
        address: selectedClient.address || '',
        poblacion: selectedClient.poblacion || '',
        provincia: selectedClient.provincia || '',
        cp: '',
        empresa: '',
        tarifa: '0',
        descuento: '0',
        iban: '',
        idioma: 'ES',
        cumpleanos: '',
        tipo_doc: 'DNI',
        notes: selectedClient.notes || '',
      });
    }
  };

  const handleDelete = async () => {
    if (!selectedClient) return;
    if (!confirm(`¿Eliminar cliente ${selectedClient.name}?`)) return;

    try {
      const response: { success: boolean; error?: string } = await invoke('delete_client', { id: selectedClient.id });
      if (response.success) {
        loadClients();
        setSelectedClient(null);
      } else {
        alert(`Error: ${response.error}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async () => {
    try {
      if (mode === 'new') {
        const input = {
          nif: form.nif || null,
          name: form.name,
          apellido1: form.apellido1 || null,
          apellido2: form.apellido2 || null,
          phone: form.phone,
          email: form.email || null,
          address: form.address || null,
          poblacion: form.poblacion || null,
          provincia: form.provincia || null,
          notes: form.notes || null,
        };
        const response: { success: boolean; data?: Client; error?: string } = await invoke('create_client', { input });
        if (response.success) {
          alert('Cliente creado correctamente');
          setMode('list');
          loadClients();
          if (returnTo && response.data) {
            navigate(returnTo, { state: { selectedClient: response.data } });
          }
        } else {
          alert(`Error: ${response.error}`);
        }
      } else if (mode === 'edit' && selectedClient) {
        const input = {
          id: selectedClient.id,
          nif: form.nif || null,
          name: form.name || null,
          apellido1: form.apellido1 || null,
          apellido2: form.apellido2 || null,
          phone: form.phone || null,
          email: form.email || null,
          address: form.address || null,
          poblacion: form.poblacion || null,
          provincia: form.provincia || null,
          notes: form.notes || null,
        };
        const response: { success: boolean; error?: string } = await invoke('update_client', { input });
        if (response.success) {
          alert('Cliente actualizado');
          setMode('list');
          loadClients();
        } else {
          alert(`Error: ${response.error}`);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancel = () => {
    setMode('list');
    setForm(emptyForm);
    if (returnTo) navigate(returnTo);
  };

  return (
    <div className="main-content">
      <div className="view-container">
        <div className="view-title">Gestión de Clientes</div>

        {mode === 'list' ? (
          <>
            {/* Search + sidebar actions */}
            <div className="clientes-layout">
              <div className="clientes-sidebar">
                <div style={{ marginBottom: '8px' }}>
                  <input
                    style={{ width: '100%', padding: '5px', borderRadius: '4px', border: '1px solid #a0b8d8', fontSize: '0.75rem' }}
                    placeholder="Buscar..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') handleSearch(); }}
                  />
                </div>
                <button className="btn-action-side" onClick={handleSearch}>Buscar</button>
                <button className="btn-action-side" onClick={handleEdit}>Modificar</button>
                <button className="btn-action-side" onClick={handleNew}>Nuevo</button>
                <button className="btn-action-side danger" onClick={handleDelete}>Borrar</button>
                <button className="btn-action-side" onClick={loadClients}>Lista</button>
              </div>

              {/* Table */}
              <div className="data-table-container" style={{ flex: 1 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Nombre</th>
                      <th>Apellido1</th>
                      <th>Apellido2</th>
                      <th>Teléfono</th>
                      <th>NIF/CIF</th>
                      <th>Dirección</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clients.map(client => (
                      <tr
                        key={client.id}
                        className={selectedClient?.id === client.id ? 'selected' : ''}
                        onClick={() => setSelectedClient(client)}
                        onDoubleClick={() => { setSelectedClient(client); handleEdit(); }}
                      >
                        <td>{client.code}</td>
                        <td>{client.name}</td>
                        <td>{client.apellido1 || ''}</td>
                        <td>{client.apellido2 || ''}</td>
                        <td>{client.phone}</td>
                        <td>{client.nif || ''}</td>
                        <td>{client.address || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Expanded form */}
            <div className="gc-form-layout">
              {/* Photo + code */}
              <div className="gc-photo-col">
                <div className="gc-photo-placeholder">
                  <span style={{ fontSize: '0.72rem', color: '#88b0d8' }}>Foto</span>
                </div>
                <div className="gc-field-sm">
                  <label>Código</label>
                  <input value={selectedClient?.code || 'Auto'} readOnly />
                </div>
                <div className="gc-field-sm">
                  <label>Tipo Doc.</label>
                  <select value={form.tipo_doc} onChange={e => setForm({ ...form, tipo_doc: e.target.value })}>
                    <option>DNI</option><option>NIE</option><option>Pasaporte</option><option>CIF</option>
                  </select>
                </div>
                <div className="gc-field-sm">
                  <label>NIF / CIF</label>
                  <input value={form.nif} onChange={e => setForm({ ...form, nif: e.target.value })} />
                </div>
                <div className="gc-field-sm">
                  <label>Idioma</label>
                  <select value={form.idioma} onChange={e => setForm({ ...form, idioma: e.target.value })}>
                    <option value="ES">Español</option><option value="EN">English</option><option value="FR">Français</option>
                  </select>
                </div>
                <button className="gc-btn-photo">📷 Añadir Foto</button>
              </div>

              {/* Main fields grid */}
              <div className="gc-fields-grid">
                <div className="gc-field"><label>Nombre</label>
                  <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div className="gc-field"><label>Apellido 1º</label>
                  <input value={form.apellido1} onChange={e => setForm({ ...form, apellido1: e.target.value })} /></div>
                <div className="gc-field"><label>Apellido 2º</label>
                  <input value={form.apellido2} onChange={e => setForm({ ...form, apellido2: e.target.value })} /></div>
                <div className="gc-field"><label>Empresa</label>
                  <input value={form.empresa} onChange={e => setForm({ ...form, empresa: e.target.value })} /></div>

                <div className="gc-field"><label>Teléfono</label>
                  <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="gc-field"><label>Móvil</label>
                  <input value={form.movil} onChange={e => setForm({ ...form, movil: e.target.value })} /></div>
                <div className="gc-field"><label>Email</label>
                  <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                <div className="gc-field"><label>Cumpleaños</label>
                  <input type="date" value={form.cumpleanos} onChange={e => setForm({ ...form, cumpleanos: e.target.value })} /></div>

                <div className="gc-field gc-span2"><label>Dirección</label>
                  <input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
                <div className="gc-field"><label>C.P.</label>
                  <input value={form.cp} onChange={e => setForm({ ...form, cp: e.target.value })} /></div>
                <div className="gc-field"><label>Población</label>
                  <input value={form.poblacion} onChange={e => setForm({ ...form, poblacion: e.target.value })} /></div>

                <div className="gc-field"><label>Provincia</label>
                  <input value={form.provincia} onChange={e => setForm({ ...form, provincia: e.target.value })} /></div>
                <div className="gc-field"><label>Tarifa</label>
                  <select value={form.tarifa} onChange={e => setForm({ ...form, tarifa: e.target.value })}>
                    <option value="0">General</option><option value="1">Preferente</option><option value="2">VIP</option>
                  </select></div>
                <div className="gc-field"><label>Descuento %</label>
                  <input type="number" min="0" max="100" step="0.1" value={form.descuento} onChange={e => setForm({ ...form, descuento: e.target.value })} /></div>
                <div className="gc-field"><label>IBAN</label>
                  <input value={form.iban} onChange={e => setForm({ ...form, iban: e.target.value })} placeholder="ES00 0000 0000 00" /></div>

                <div className="gc-field gc-span4"><label>Observaciones</label>
                  <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
              </div>

              {/* Action sidebar */}
              <div className="clientes-actions">
                <button className="btn-accept" onClick={handleSave}>Aceptar</button>
                <button className="btn-cancel" onClick={handleCancel}>Cancelar</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
