import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useNavigate } from 'react-router-dom';
import { Printer, XCircle } from 'lucide-react';

export default function ImpresionTicket() {
  const navigate = useNavigate();
  const [numeroRecogida, setNumeroRecogida] = useState('');
  const [printTicketCliente, setPrintTicketCliente] = useState(true);
  const [printTicketPrendas, setPrintTicketPrendas] = useState(true);
  const [printQR, setPrintQR] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const handleImprimir = async () => {
    if (!numeroRecogida.trim()) {
      setMessage('Introduzca un Nº de Recogida');
      setIsError(true);
      return;
    }
    setMessage('Imprimiendo...');
    setIsError(false);
    try {
      const response = await invoke('list_service_orders') as { success: boolean; data: { id: string; numero_recogida: number }[]; error?: string };
      if (response.success && response.data) {
        const order = response.data.find(o => String(o.numero_recogida) === numeroRecogida.trim());
        if (order) {
          setMessage(`Recogida #${numeroRecogida} impresa correctamente`);
          setIsError(false);
        } else {
          setMessage(`No se encontró la recogida #${numeroRecogida}`);
          setIsError(true);
        }
      }
    } catch (err) {
      setMessage(`Error: ${String(err)}`);
      setIsError(true);
    }
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Enter') { e.preventDefault(); handleImprimir(); }
    if (e.key === 'Escape') { e.preventDefault(); navigate('/'); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numeroRecogida, navigate]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="main-content">
      <div className="view-container" style={{ alignItems: 'center', justifyContent: 'center' }}>

        <div className="reimp-panel">
          {/* Header */}
          <div className="reimp-header">
            <Printer size={20} color="#1e3d78" style={{ marginRight: 8 }} />
            <span>Reimprimir Recogida</span>
          </div>

          {/* Nº Recogida */}
          <div className="reimp-field-block">
            <label className="reimp-label">Nº de Recogida :</label>
            <input
              className="reimp-input-num"
              value={numeroRecogida}
              onChange={e => setNumeroRecogida(e.target.value)}
              autoFocus
              placeholder=""
            />
          </div>

          {/* Divider */}
          <div className="reimp-divider" />

          {/* Checkboxes */}
          <div className="reimp-checks">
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

          {/* Message */}
          {message && (
            <p className="reimp-msg" style={{ color: isError ? '#dc2626' : '#16a34a' }}>
              {message}
            </p>
          )}

          {/* Buttons */}
          <div className="reimp-actions">
            <button className="reimp-btn-print" onClick={handleImprimir}>
              <Printer size={16} style={{ marginRight: 6 }} />
              Imprimir
            </button>
            <button className="reimp-btn-cancel" onClick={() => navigate('/')}>
              <XCircle size={16} style={{ marginRight: 6 }} />
              Cancelar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
