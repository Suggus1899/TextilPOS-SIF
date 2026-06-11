import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useNavigate, useParams } from 'react-router-dom';
import { XCircle, PenLine, Printer, Search, Trash2, LogOut } from 'lucide-react';
import ModalCobros from './ModalCobros';
import type { PagoResult } from './ModalCobros';

interface OrderItem {
  id: string;
  garment_description: string;
  description: string | null;
  quantity: number;
  unit_price_cents: number;
  fecha_entrega: string | null;
  hora_entrega: string | null;
  observaciones: string | null;
  entregado: boolean;
}

interface OrderDetail {
  id: string;
  numero_recogida: number;
  client_name: string;
  client_apellido1: string | null;
  client_phone: string;
  operario: string;
  fecha: string;
  notes: string | null;
  items: OrderItem[];
  total_cents: number;
  pagado_cents: number;
}

export default function EntregarDetalle() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [selectedItem, setSelectedItem] = useState<number | null>(null);
  const [showCobros, setShowCobros] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pagadoCents, setPagadoCents] = useState(0);
  const [obsEntrega, setObsEntrega] = useState('');
  const [printTicket, setPrintTicket] = useState(false);
  const [factAutomatic, setFactAutomatic] = useState(false);
  const [printAuto, setPrintAuto] = useState(false);

  const now = new Date();
  const fecha = now.toLocaleDateString('es-ES');
  const hora = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

  useEffect(() => {
    if (!id) return;
    invoke('get_service_order', { id })
      .then((res: unknown) => {
        const r = res as { success: boolean; data: OrderDetail };
        if (r.success) {
          setOrder(r.data);
          setPagadoCents(r.data.pagado_cents || 0);
        }
      })
      .catch(() => {});
  }, [id]);

  const totalCents = order?.total_cents ?? 0;
  const pendienteCents = Math.max(0, totalCents - pagadoCents);

  const handleEntregarTodo = () => {
    if (!order) return;
    setShowCobros(true);
  };

  const handleCobrosAceptar = (pago: PagoResult) => {
    setPagadoCents(pago.totalPagadoCents);
    setShowCobros(false);
    setShowConfirm(true);
  };

  const handleGuardar = async () => {
    if (!order) return;
    try {
      await invoke('deliver_service_order', {
        orderId: order.id,
        pagadoCents,
        obsEntrega: obsEntrega || null,
      });
      navigate('/entregar');
    } catch (err) {
      alert(`Error: ${String(err)}`);
    }
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (showCobros || showConfirm) return;
    if (e.key === 'F5') { e.preventDefault(); handleEntregarTodo(); }
    if (e.key === 'F6') { e.preventDefault(); setShowCobros(true); }
    if (e.key === 'F12') { e.preventDefault(); setShowConfirm(true); }
    if (e.key === 'Escape') { e.preventDefault(); navigate('/entregar'); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCobros, showConfirm, order]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!order) {
    return (
      <div className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#1e56b4', fontSize: '1rem' }}>Cargando recogida...</p>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="view-container" style={{ padding: '6px 8px' }}>

        {/* Header */}
        <div className="rp-header">
          <div className="rp-header-field">
            <button className="rp-btn-fecha">F8 Fecha:</button>
            <input className="rp-input-fecha" value={fecha} readOnly />
            <input className="rp-input-fecha" value={hora} readOnly style={{ width: 64, marginLeft: 4 }} />
          </div>
          <div className="rp-header-field" style={{ marginLeft: 'auto' }}>
            <span className="rp-label">Nº de Entrega :</span>
            <input className="rp-input-sm" value={order.numero_recogida} readOnly style={{ width: 70 }} />
          </div>
        </div>

        <div className="rp-body">

          {/* CENTER: items table + obs */}
          <div className="rp-center">
            <div className="rp-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 22 }}></th>
                    <th>Prenda / Servicio</th>
                    <th style={{ width: 50 }}>Cant.</th>
                    <th style={{ width: 70 }}>Importe</th>
                    <th style={{ width: 95 }}>F. Entrega</th>
                    <th style={{ width: 65 }}>Hora</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, idx) => (
                    <tr key={item.id}
                      className={selectedItem === idx ? 'selected' : ''}
                      onClick={() => setSelectedItem(idx)}
                      style={{ opacity: item.entregado ? 0.45 : 1 }}
                    >
                      <td style={{ textAlign: 'center', fontSize: '0.68rem', color: '#888' }}>{idx + 1}</td>
                      <td>{item.garment_description}{item.description ? ` – ${item.description}` : ''}</td>
                      <td>{item.quantity}</td>
                      <td>{(item.unit_price_cents / 100).toFixed(2)}</td>
                      <td>{item.fecha_entrega || ''}</td>
                      <td>{item.hora_entrega || ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Obs prenda seleccionada */}
            <div className="rp-obs-row">
              <label className="rp-obs-label">Observaciones de la prenda seleccionada :</label>
              <input className="rp-obs-input"
                value={selectedItem !== null ? (order.items[selectedItem]?.observaciones || '') : ''}
                readOnly />
              <span style={{ marginLeft: 12, fontSize: '0.75rem', color: '#666' }}>
                Ent. Pre.: {selectedItem !== null ? (order.items[selectedItem]?.fecha_entrega || '') : ''}
              </span>
            </div>

            {/* Obs recogida */}
            <div className="rp-obs-row" style={{ marginTop: 4 }}>
              <label className="rp-obs-label">Observaciones de la Recogida :</label>
              <input className="rp-obs-input" value={order.notes || ''} readOnly />
              <button className="rp-btn-foto" style={{ marginLeft: 8 }}>F7 Obs. Entrega</button>
              <input className="rp-obs-input" value={obsEntrega} onChange={e => setObsEntrega(e.target.value)}
                style={{ marginLeft: 8 }} placeholder="" />
            </div>

            {/* Footer checkboxes + "Se guarda en" */}
            <div className="rp-footer-checks" style={{ marginTop: 4, gap: 16 }}>
              <label className="rp-check-item">
                <input type="checkbox" checked={printTicket} onChange={e => setPrintTicket(e.target.checked)} />
                <span>Imprimir Ticket de la Entrega</span>
              </label>
              <button className="rp-btn-foto" style={{ marginLeft: 'auto' }}>Se guarda en</button>
            </div>
            <div className="rp-footer-checks" style={{ gap: 16 }}>
              <label className="rp-check-item">
                <input type="checkbox" checked={factAutomatic} onChange={e => setFactAutomatic(e.target.checked)} />
                <span>Facturación automática en la entrega</span>
              </label>
              <label className="rp-check-item">
                <input type="checkbox" checked={printAuto} onChange={e => setPrintAuto(e.target.checked)} />
                <span>Impresión automática al facturar</span>
              </label>
            </div>
          </div>

          {/* RIGHT info panels (numbered 1-5) */}
          <div className="ed-panels">
            {/* 1 - Dependiente */}
            <div className="ed-panel-num"><span className="ed-num">1</span>
              <div className="ed-panel-body">
                <button className="rp-btn-cliente" style={{ width: '100%' }}>F1 Dependiente</button>
                <input className="rp-field-input" value={order.operario} readOnly />
              </div>
            </div>

            {/* 2 - Cliente */}
            <div className="ed-panel-num"><span className="ed-num">2</span>
              <div className="ed-panel-body">
                <button className="rp-btn-cliente" style={{ width: '100%' }}>F2 Cliente</button>
                <div className="rp-field-block">
                  <label className="rp-field-label">Teléfono :</label>
                  <input className="rp-field-input" value={order.client_phone} readOnly />
                </div>
                <div className="rp-field-block">
                  <label className="rp-field-label">Nombre :</label>
                  <input className="rp-field-input" value={order.client_name} readOnly />
                </div>
                <div className="rp-field-block">
                  <label className="rp-field-label">Apellido 1 :</label>
                  <input className="rp-field-input" value={order.client_apellido1 || ''} readOnly />
                </div>
                <div className="rp-field-block">
                  <label className="rp-field-label">Apellido 2 :</label>
                  <input className="rp-field-input" value="" readOnly />
                </div>
              </div>
            </div>

            {/* 3 - spacer */}
            <div className="ed-panel-num"><span className="ed-num">3</span><div className="ed-panel-body" /></div>

            {/* 4 - Entregar todo + total */}
            <div className="ed-panel-num"><span className="ed-num" style={{ visibility: 'hidden' }}>4</span>
              <div className="ed-panel-body" style={{ gap: 6 }}>
                <button className="ed-btn-entregar-todo" onClick={handleEntregarTodo}>
                  <span>F5 Entregar todo</span>
                  <span style={{ fontSize: '1.4rem', marginLeft: 8 }}>👕</span>
                </button>
                <div className="ed-total-row">
                  <span>TOTAL ENT. :</span>
                  <input value={(totalCents / 100).toFixed(2)} readOnly className="ed-total-input" />
                </div>
                <button className="ed-btn-cobrar" onClick={() => setShowCobros(true)}>F6 Cobrar</button>
                <div className="ed-pago-row">
                  <div>
                    <label>Pagado :</label>
                    <input value={(pagadoCents / 100).toFixed(2)} readOnly className="ed-pago-input" />
                  </div>
                  <div>
                    <label>Pendiente :</label>
                    <input value={(pendienteCents / 100).toFixed(2)} readOnly className="ed-pago-input"
                      style={{ color: pendienteCents > 0 ? '#1e56b4' : '#333', fontWeight: pendienteCents > 0 ? 'bold' : 'normal' }} />
                  </div>
                </div>
              </div>
            </div>

            {/* 5 - Guardar */}
            <div className="ed-panel-num"><span className="ed-num" style={{ visibility: 'hidden' }}>5</span>
              <div className="ed-panel-body">
                <button className="ed-btn-guardar" onClick={() => setShowConfirm(true)}>F12 Guardar</button>
              </div>
            </div>
          </div>

          {/* FAR RIGHT sidebar */}
          <div className="rp-right">
            <button className="rp-side-btn" onClick={() => navigate('/entregar')}>
              <XCircle size={22} color="#dc2626" />
              <span>Cancelar</span>
            </button>
            <button className="rp-side-btn"><PenLine size={20} color="#1e56b4" /><span>Modificar</span></button>
            <button className="rp-side-btn"><Printer size={20} color="#1e56b4" /><span>Imprimir</span></button>
            <button className="rp-side-btn"><Search size={20} color="#1e56b4" /><span>Buscar</span></button>
            <button className="rp-side-btn"><Trash2 size={20} color="#1e56b4" /><span>Eliminar</span></button>
            <button className="rp-side-btn" onClick={() => navigate('/')}>
              <LogOut size={20} color="#1e56b4" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal Cobros */}
      {showCobros && (
        <ModalCobros
          totalCents={pendienteCents}
          onAceptar={handleCobrosAceptar}
          onCancelar={() => setShowCobros(false)}
        />
      )}

      {/* Confirm save */}
      {showConfirm && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ minWidth: 340 }}>
            <h3>Finalizar la Entrega</h3>
            <p style={{ textAlign: 'center', fontSize: '0.9rem', margin: '12px 0' }}>¿Quiere Guardar la Entrega?</p>
            <div className="footer-btn-row" style={{ justifyContent: 'center' }}>
              <button className="btn-footer blue" onClick={() => { setShowConfirm(false); handleGuardar(); }}>Aceptar</button>
              <button className="btn-footer red" onClick={() => setShowConfirm(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
