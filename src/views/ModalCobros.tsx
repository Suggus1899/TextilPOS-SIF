import { useState, useEffect, useCallback } from 'react';

interface Props {
  totalCents: number;
  onAceptar: (pago: PagoResult) => void;
  onCancelar: () => void;
}

export interface PagoResult {
  efectivoCents: number;
  tarjetaCents: number;
  bizumCents: number;
  transferenciaCents: number;
  totalPagadoCents: number;
  cambioCents: number;
}

export default function ModalCobros({ totalCents, onAceptar, onCancelar }: Props) {
  const [efectivo, setEfectivo] = useState('');
  const [tarjeta, setTarjeta] = useState('0.00');
  const [bizum, setBizum] = useState('0.00');
  const [transferencia, setTransferencia] = useState('0.00');

  const parse = (v: string) => Math.round(parseFloat(v.replace(',', '.') || '0') * 100);

  const efectivoCents = parse(efectivo);
  const tarjetaCents = parse(tarjeta);
  const bizumCents = parse(bizum);
  const transferenciaCents = parse(transferencia);

  const totalPagado = efectivoCents + tarjetaCents + bizumCents + transferenciaCents;
  const cambio = totalPagado - totalCents;
  const pendiente = Math.max(0, totalCents - totalPagado);

  const fmt = (c: number) => (c / 100).toFixed(2);

  const handleSetFull = (setter: (v: string) => void, others: string[]) => {
    const othersPaid = others.reduce((s, v) => s + parse(v), 0);
    const remaining = Math.max(0, totalCents - othersPaid);
    setter(fmt(remaining));
  };

  const handleAceptar = () => {
    if (pendiente > 0) { alert('El importe pendiente debe ser 0 para aceptar'); return; }
    onAceptar({
      efectivoCents,
      tarjetaCents,
      bizumCents,
      transferenciaCents,
      totalPagadoCents: totalPagado,
      cambioCents: Math.max(0, cambio),
    });
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'F1') { e.preventDefault(); handleSetFull(setEfectivo, [tarjeta, bizum, transferencia]); }
    if (e.key === 'F2') { e.preventDefault(); handleSetFull(setTarjeta, [efectivo, bizum, transferencia]); }
    if (e.key === 'F3') { e.preventDefault(); handleSetFull(setBizum, [efectivo, tarjeta, transferencia]); }
    if (e.key === 'F4') { e.preventDefault(); handleSetFull(setTransferencia, [efectivo, tarjeta, bizum]); }
    if (e.key === 'F12') { e.preventDefault(); handleAceptar(); }
    if (e.key === 'Escape') { e.preventDefault(); onCancelar(); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [efectivo, tarjeta, bizum, transferencia, totalCents]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const methods = [
    { key: 'efectivo', label: 'F1 Efectivo', value: efectivo, setter: setEfectivo, others: [tarjeta, bizum, transferencia],
      icon: '💵' },
    { key: 'tarjeta', label: 'F2 Tarjeta', value: tarjeta, setter: setTarjeta, others: [efectivo, bizum, transferencia],
      icon: '💳' },
    { key: 'bizum', label: 'F3 Bizum', value: bizum, setter: setBizum, others: [efectivo, tarjeta, transferencia],
      icon: '📱' },
    { key: 'transferencia', label: 'F4 Transferencia', value: transferencia, setter: setTransferencia, others: [efectivo, tarjeta, bizum],
      icon: '🏦' },
  ];

  return (
    <div className="modal-overlay">
      <div className="cobros-container">
        {/* F12 Aceptar top-right */}
        <button className="cobros-btn-accept" onClick={handleAceptar}>
          <span className="cobros-accept-icon">✚</span>
          <span>F12 Aceptar</span>
        </button>

        {/* Payment methods row */}
        <div className="cobros-methods">
          {methods.map(m => (
            <div key={m.key} className="cobros-method">
              <button
                className="cobros-method-btn"
                onClick={() => handleSetFull(m.setter, m.others)}
              >
                <span className="cobros-method-icon">{m.icon}</span>
                <span className="cobros-method-label">{m.label}</span>
              </button>
              <input
                className="cobros-amount-input"
                value={m.value}
                onChange={e => m.setter(e.target.value)}
                onFocus={e => e.target.select()}
              />
            </div>
          ))}
        </div>

        <p className="cobros-hint">
          Selecciona el sistema de cobro pulsando en el botón o introduce la cantidad a cobrar en la casilla correspondiente
        </p>

        {/* Footer: cambio + pendiente + cancelar */}
        <div className="cobros-footer">
          <div className="cobros-summary">
            <label>Cambio :</label>
            <input className="cobros-summary-input" value={fmt(Math.max(0, cambio))} readOnly />
          </div>
          <div className="cobros-summary">
            <label>Importe Pendiente :</label>
            <input
              className="cobros-summary-input"
              value={fmt(pendiente)}
              readOnly
              style={{ color: pendiente > 0 ? '#1e56b4' : '#333', fontWeight: pendiente > 0 ? 'bold' : 'normal' }}
            />
          </div>
          <button className="cobros-btn-cancel" onClick={onCancelar}>
            <span style={{ fontSize: '1.2rem' }}>✕</span>
            <span>Cancelar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
