import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useNavigate, useLocation } from 'react-router-dom';
import { XCircle, PenLine, Printer, Search, Trash2, LogOut, Camera } from 'lucide-react';
import AnadirPrenda from './AnadirPrenda';

interface OrderItem {
  garment_description: string;
  description: string | null;
  quantity: number;
  unit_price_cents: number;
  fecha_entrega: string | null;
  hora_entrega: string | null;
  observaciones: string | null;
}

interface SelectedClient {
  id: string;
  name: string;
  apellido1: string | null;
  phone: string;
}

export default function RecogerPrendas() {
  const navigate = useNavigate();
  const location = useLocation();
  const [operario, setOperario] = useState('Operario 01');
  const [numeroRecogida, setNumeroRecogida] = useState('');
  const fecha = new Date().toLocaleDateString('es-ES');

  const [clientPhone, setClientPhone] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientApellido, setClientApellido] = useState('');
  const [clientId, setClientId] = useState<string | null>(null);

  const [showAnadirPrenda, setShowAnadirPrenda] = useState(false);

  useEffect(() => {
    const state = location.state as { selectedClient?: SelectedClient } | null;
    if (state?.selectedClient) {
      setClientId(state.selectedClient.id);
      setClientName(state.selectedClient.name);
      setClientApellido(state.selectedClient.apellido1 || '');
      setClientPhone(state.selectedClient.phone);
    }
  }, [location.state]);

  const [items, setItems] = useState<OrderItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<number | null>(null);

  const [printTicketCliente, setPrintTicketCliente] = useState(false);
  const [printTicketPrendas, setPrintTicketPrendas] = useState(false);
  const [printQR, setPrintQR] = useState(false);

  const totalCents = items.reduce((sum, i) => sum + i.unit_price_cents * i.quantity, 0);
  const baseCents = Math.round(totalCents / 1.21);
  const ivaCents = totalCents - baseCents;

  const selectedObs = selectedItem !== null ? (items[selectedItem]?.observaciones || '') : '';

  const removeItem = () => {
    if (selectedItem !== null) {
      setItems(items.filter((_, i) => i !== selectedItem));
      setSelectedItem(null);
    }
  };

  const updateItem = (index: number, field: keyof OrderItem, value: string | number | null) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  };

  const handleGuardar = async () => {
    if (!clientId) { alert('Seleccione un cliente primero'); return; }
    if (items.length === 0) { alert('Añada al menos una prenda'); return; }
    try {
      const input = {
        client_id: clientId,
        operario,
        items: items.map(i => ({ ...i, id: null })),
        notes: null,
      };
      const response = await invoke('create_service_order', { input }) as { success: boolean; data?: { numero_recogida: number }; error?: string };
      if (response.success && response.data) {
        setNumeroRecogida(response.data.numero_recogida.toString());
        alert(`Recogida #${response.data.numero_recogida} guardada correctamente`);
        navigate('/');
      } else {
        alert(`Error: ${response.error}`);
      }
    } catch (err) {
      alert(`Error: ${String(err)}`);
    }
  };

  const handleBuscarCliente = () => {
    navigate('/buscar-cliente', { state: { returnTo: '/recoger' } });
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    switch (e.key) {
      case 'F1': e.preventDefault(); document.getElementById('input-operario')?.focus(); break;
      case 'F2': e.preventDefault(); handleBuscarCliente(); break;
      case 'F6': e.preventDefault(); handleGuardar(); break;
      case 'F12': e.preventDefault(); handleGuardar(); break;
      case 'Escape': e.preventDefault(); navigate('/'); break;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, items, operario, navigate]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="main-content">
      <div className="view-container" style={{ padding: '8px 10px' }}>

        {/* Header bar */}
        <div className="rp-header">
          <button className="rp-btn-dep" id="input-operario" onClick={() => document.getElementById('input-operario-txt')?.focus()}>
            F1 Dependiente
          </button>
          <input id="input-operario-txt" className="rp-input-dep" value={operario} onChange={e => setOperario(e.target.value)} />
          <div className="rp-header-field">
            <span className="rp-label">Nº Recogida :</span>
            <input className="rp-input-sm" value={numeroRecogida} readOnly />
          </div>
          <div className="rp-header-field">
            <button className="rp-btn-fecha">F8 Fecha:</button>
            <input className="rp-input-fecha" value={fecha} readOnly />
          </div>
        </div>

        {/* Body */}
        <div className="rp-body">

          {/* LEFT panel */}
          <div className="rp-left">
            <button className="rp-btn-cliente" onClick={handleBuscarCliente}>F2 Cliente</button>

            <div className="rp-field-block">
              <label className="rp-field-label">Teléfono :</label>
              <input className="rp-field-input" value={clientPhone} onChange={e => setClientPhone(e.target.value)} placeholder="" />
            </div>
            <div className="rp-field-block">
              <label className="rp-field-label">Nombre :</label>
              <input className="rp-field-input" value={clientName} readOnly placeholder="" />
            </div>
            <div className="rp-field-block">
              <label className="rp-field-label">Apellido 1 :</label>
              <input className="rp-field-input" value={clientApellido} readOnly placeholder="" />
            </div>

            <div className="rp-add-remove-row">
              <button className="rp-btn-anadir" onClick={() => setShowAnadirPrenda(true)}>
                <span style={{ fontSize: '1.1rem', marginRight: 4 }}>+</span> Añadir Prenda
              </button>
              <button className="rp-btn-eliminar" onClick={removeItem}>
                <span style={{ fontSize: '1.1rem', marginRight: 4 }}>–</span> Eliminar Prenda
              </button>
            </div>

            {/* Totals */}
            <div className="rp-totals">
              <div className="rp-total-row">
                <span className="rp-total-label">Base Imponible:</span>
                <span className="rp-total-val">{(baseCents / 100).toFixed(2)}</span>
              </div>
              <div className="rp-total-row">
                <span className="rp-total-label">Importe IVA:</span>
                <span className="rp-total-val">{(ivaCents / 100).toFixed(2)}</span>
              </div>
              <div className="rp-total-row rp-total-main">
                <span className="rp-total-label">TOTAL:</span>
                <span className="rp-total-val">{(totalCents / 100).toFixed(2)}</span>
              </div>
            </div>

            <button className="rp-btn-cobrar" onClick={handleGuardar}>F6 Cobrar</button>
            <button className="rp-btn-guardar" onClick={handleGuardar}>F12 Guardar</button>
          </div>

          {/* CENTER - table + obs + footer */}
          <div className="rp-center">
            <div className="rp-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 28 }}></th>
                    <th>Prenda</th>
                    <th>Descripción</th>
                    <th style={{ width: 50 }}>Cant.</th>
                    <th style={{ width: 70 }}>Importe</th>
                    <th style={{ width: 95 }}>F. Entrega</th>
                    <th style={{ width: 68 }}>Hora</th>
                    <th style={{ width: 20 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={idx} className={selectedItem === idx ? 'selected' : ''} onClick={() => setSelectedItem(idx)}>
                      <td style={{ textAlign: 'center', color: '#888', fontSize: '0.7rem' }}>{idx + 1}</td>
                      <td>
                        <input style={{ width: '100%', border: 'none', background: 'transparent', fontSize: '0.78rem' }}
                          value={item.garment_description}
                          onChange={e => updateItem(idx, 'garment_description', e.target.value)} />
                      </td>
                      <td>
                        <input style={{ width: '100%', border: 'none', background: 'transparent', fontSize: '0.78rem' }}
                          value={item.description || ''}
                          onChange={e => updateItem(idx, 'description', e.target.value || null)} />
                      </td>
                      <td>
                        <input type="number" style={{ width: '44px', border: 'none', background: 'transparent', fontSize: '0.78rem' }}
                          value={item.quantity}
                          onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value) || 1)} />
                      </td>
                      <td>
                        <input type="number" step="0.01" style={{ width: '64px', border: 'none', background: 'transparent', fontSize: '0.78rem' }}
                          value={(item.unit_price_cents / 100).toFixed(2)}
                          onChange={e => updateItem(idx, 'unit_price_cents', Math.round(parseFloat(e.target.value || '0') * 100))} />
                      </td>
                      <td>
                        <input type="date" style={{ width: '90px', border: 'none', background: 'transparent', fontSize: '0.73rem' }}
                          value={item.fecha_entrega || ''}
                          onChange={e => updateItem(idx, 'fecha_entrega', e.target.value || null)} />
                      </td>
                      <td>
                        <input type="time" style={{ width: '62px', border: 'none', background: 'transparent', fontSize: '0.73rem' }}
                          value={item.hora_entrega || ''}
                          onChange={e => updateItem(idx, 'hora_entrega', e.target.value || null)} />
                      </td>
                      <td></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Observations of selected item */}
            <div className="rp-obs-row">
              <label className="rp-obs-label">Observaciones de la prenda seleccionada :</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1 }}>
                <input className="rp-obs-input"
                  value={selectedObs}
                  onChange={e => selectedItem !== null && updateItem(selectedItem, 'observaciones', e.target.value || null)}
                  placeholder="" />
                <button className="rp-btn-foto">
                  <Camera size={14} style={{ marginRight: 4 }} /> Foto
                </button>
              </div>
            </div>

            {/* Footer checkboxes */}
            <div className="rp-footer-checks">
              <label className="rp-check-item">
                <input type="checkbox" checked={printTicketCliente} onChange={e => setPrintTicketCliente(e.target.checked)} />
                <span>Imprimir Ticket del Cliente</span>
              </label>
              <label className="rp-check-item">
                <input type="checkbox" checked={printTicketPrendas} onChange={e => setPrintTicketPrendas(e.target.checked)} />
                <span>Imprimir Ticket de las prendas</span>
              </label>
              <label className="rp-check-item">
                <input type="checkbox" checked={printQR} onChange={e => setPrintQR(e.target.checked)} />
                <span>Imprimir Ticket con QR</span>
              </label>
            </div>
          </div>

          {/* RIGHT sidebar */}
          <div className="rp-right">
            <button className="rp-side-btn" onClick={() => navigate('/')}>
              <XCircle size={22} color="#dc2626" />
              <span>Cancelar</span>
            </button>
            <button className="rp-side-btn" onClick={() => {}}>
              <PenLine size={20} color="#1e56b4" />
              <span>Modificar</span>
            </button>
            <button className="rp-side-btn" onClick={() => {}}>
              <Printer size={20} color="#1e56b4" />
              <span>Imprimir</span>
            </button>
            <button className="rp-side-btn" onClick={handleBuscarCliente}>
              <Search size={20} color="#1e56b4" />
              <span>Buscar</span>
            </button>
            <button className="rp-side-btn" onClick={removeItem}>
              <Trash2 size={20} color="#1e56b4" />
              <span>Eliminar</span>
            </button>
            <button className="rp-side-btn" onClick={() => navigate('/')}>
              <LogOut size={20} color="#1e56b4" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal Añadir Prenda */}
      {showAnadirPrenda && (
        <AnadirPrenda
          onAceptar={(newItems) => {
            setItems(prev => [...prev, ...newItems]);
            setShowAnadirPrenda(false);
          }}
          onCancelar={() => setShowAnadirPrenda(false)}
        />
      )}
    </div>
  );
}
