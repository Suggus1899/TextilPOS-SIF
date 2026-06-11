import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Minus, Plus } from 'lucide-react';

interface GarmentType {
  id: string;
  category: string;
  name: string;
  base_price_cents: number;
  image_path?: string | null;
}

interface OrderItem {
  garment_description: string;
  description: string | null;
  quantity: number;
  unit_price_cents: number;
  fecha_entrega: string | null;
  hora_entrega: string | null;
  observaciones: string | null;
}

interface PendingItem extends OrderItem {
  imageUrl?: string;
}

interface Props {
  onAceptar: (items: OrderItem[]) => void;
  onCancelar: () => void;
}

const ITEMS_PER_PAGE = 16;

const SERVICIOS = ['F1 Limp. Seco', 'F2 Plancha', 'F3 AUTO SERVICIO'];

const defaultDelivery = () => {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().slice(0, 10);
};

export default function AnadirPrenda({ onAceptar, onCancelar }: Props) {
  const [garmentTypes, setGarmentTypes] = useState<GarmentType[]>([]);
  const [servicioIdx, setServicioIdx] = useState(0);
  const [page, setPage] = useState(0);
  const [selectedType, setSelectedType] = useState<GarmentType | null>(null);

  const [quantity, setQuantity] = useState(1);
  const [priceCents, setPriceCents] = useState(0);
  const [codigo, setCodigo] = useState('');
  const [fechaEntrega, setFechaEntrega] = useState(defaultDelivery());
  const [horaEntrega, setHoraEntrega] = useState('21:00');
  const [observaciones, setObservaciones] = useState('');

  const [pendingItems, setPendingItems] = useState<PendingItem[]>([]);
  const [selectedPendingIdx, setSelectedPendingIdx] = useState<number | null>(null);

  useEffect(() => {
    invoke('list_garment_types').then((res: unknown) => {
      const r = res as { success: boolean; data: GarmentType[] };
      if (r.success) setGarmentTypes(r.data);
    }).catch(() => {});
  }, []);

  const serviceFilter = SERVICIOS[servicioIdx].replace(/^F\d+ /, '');
  const filtered = garmentTypes.filter(g =>
    serviceFilter === 'AUTO SERVICIO'
      ? true
      : g.category?.toLowerCase().includes(serviceFilter.toLowerCase()) || true
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const pageItems = filtered.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);

  const handleSelectType = (g: GarmentType) => {
    setSelectedType(g);
    setPriceCents(g.base_price_cents);
    setCodigo(g.id.slice(0, 4).toUpperCase());
  };

  const handleAddToPending = () => {
    if (!selectedType) return;
    const item: PendingItem = {
      garment_description: selectedType.name,
      description: `${SERVICIOS[servicioIdx].replace(/^F\d+ /, '')} ${selectedType.name}`,
      quantity,
      unit_price_cents: priceCents,
      fecha_entrega: fechaEntrega,
      hora_entrega: horaEntrega,
      observaciones: observaciones || null,
      imageUrl: selectedType.image_path || undefined,
    };
    setPendingItems(prev => [...prev, item]);
    setSelectedPendingIdx(pendingItems.length);
  };

  const handleRemovePending = () => {
    if (selectedPendingIdx === null) return;
    setPendingItems(prev => prev.filter((_, i) => i !== selectedPendingIdx));
    setSelectedPendingIdx(null);
  };

  const totalPending = pendingItems.reduce((s, i) => s + i.unit_price_cents * i.quantity, 0);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'F12') { e.preventDefault(); onAceptar(pendingItems); }
    if (e.key === 'Escape') { e.preventDefault(); onCancelar(); }
    if (e.key === 'F1') { e.preventDefault(); setServicioIdx(0); }
    if (e.key === 'F2') { e.preventDefault(); setServicioIdx(1); }
    if (e.key === 'F3') { e.preventDefault(); setServicioIdx(2); }
  }, [pendingItems, onAceptar, onCancelar]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="modal-overlay">
      <div className="ap-container">
        {/* Top: service tabs */}
        <div className="ap-tabs">
          {SERVICIOS.map((s, i) => (
            <button
              key={s}
              className={`ap-tab ${servicioIdx === i ? 'active' : ''}`}
              onClick={() => { setServicioIdx(i); setPage(0); }}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="ap-body">
          {/* LEFT: garment grid */}
          <div className="ap-grid-area">
            <div className="ap-grid">
              {pageItems.map(g => (
                <button
                  key={g.id}
                  className={`ap-garment-btn ${selectedType?.id === g.id ? 'active' : ''}`}
                  onClick={() => handleSelectType(g)}
                >
                  <div className="ap-garment-img">
                    {g.image_path ? (
                      <img src={g.image_path} alt={g.name} style={{ width: 52, height: 52, objectFit: 'contain' }} />
                    ) : (
                      <div className="ap-img-placeholder" />
                    )}
                  </div>
                  <span className="ap-garment-name">{g.name}</span>
                </button>
              ))}
              {/* Fill empty cells */}
              {Array.from({ length: Math.max(0, ITEMS_PER_PAGE - pageItems.length) }).map((_, i) => (
                <div key={`empty-${i}`} className="ap-garment-btn empty" />
              ))}
            </div>

            {/* Pagination */}
            <div className="ap-pagination">
              <button className="ap-page-btn" onClick={() => setPage(0)} disabled={page === 0}>
                <ChevronsLeft size={16} />
              </button>
              <button className="ap-page-btn" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}>
                <ChevronLeft size={16} />
              </button>
              <button className="ap-page-btn" onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>
                <ChevronRight size={16} />
              </button>
              <button className="ap-page-btn" onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1}>
                <ChevronsRight size={16} />
              </button>
            </div>
          </div>

          {/* RIGHT: detail panel + pending list */}
          <div className="ap-detail-area">
            {/* Selected item preview + fields */}
            <div className="ap-detail-top">
              <div className="ap-preview">
                {selectedType?.image_path ? (
                  <img src={selectedType.image_path} alt={selectedType.name} style={{ width: 60, height: 60, objectFit: 'contain' }} />
                ) : (
                  <div className="ap-img-placeholder" style={{ width: 60, height: 60 }} />
                )}
                <div className="ap-preview-name">{selectedType ? `${SERVICIOS[servicioIdx].replace(/^F\d+ /, '')}\n${selectedType.name}` : ''}</div>
              </div>

              <div className="ap-fields">
                <div className="ap-field-row">
                  <div className="ap-field">
                    <label>Servicio:</label>
                    <input value={selectedType ? SERVICIOS[servicioIdx].replace(/^F\d+ /, '') : ''} readOnly />
                  </div>
                  <div className="ap-field">
                    <label>Código:</label>
                    <input value={codigo} onChange={e => setCodigo(e.target.value)} className="ap-input-blue" />
                  </div>
                  <div className="ap-field">
                    <label>Importe:</label>
                    <input type="number" step="0.01"
                      value={(priceCents / 100).toFixed(2)}
                      onChange={e => setPriceCents(Math.round(parseFloat(e.target.value || '0') * 100))} />
                  </div>
                </div>

                <div className="ap-field-row">
                  <div className="ap-field ap-field-qty">
                    <label>Cantidad:</label>
                    <div className="ap-qty-row">
                      <button className="ap-qty-btn" onClick={() => setQuantity(q => Math.max(1, q - 1))}>
                        <Minus size={14} />
                      </button>
                      <input type="number" value={quantity} min={1}
                        onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                        style={{ width: 44, textAlign: 'center' }} />
                      <button className="ap-qty-btn" onClick={() => setQuantity(q => q + 1)}>
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="ap-field">
                    <label>F. Entrega:</label>
                    <div className="ap-date-row">
                      <input type="date" value={fechaEntrega} onChange={e => setFechaEntrega(e.target.value)} />
                      <span>=</span>
                    </div>
                  </div>
                  <div className="ap-field">
                    <label>Hora:</label>
                    <div className="ap-date-row">
                      <input type="time" value={horaEntrega} onChange={e => setHoraEntrega(e.target.value)} />
                      <span>=</span>
                    </div>
                  </div>
                </div>

                <div className="ap-field" style={{ gridColumn: 'span 3' }}>
                  <label>Observaciones</label>
                  <input value={observaciones} onChange={e => setObservaciones(e.target.value)} style={{ width: '100%' }} />
                </div>

                <button
                  className="ap-btn-add"
                  onClick={handleAddToPending}
                  disabled={!selectedType}
                >
                  + Añadir a la recogida
                </button>
              </div>
            </div>

            {/* Pending items list */}
            <div className="ap-pending-table">
              <table className="data-table" style={{ fontSize: '0.75rem' }}>
                <thead>
                  <tr>
                    <th style={{ width: 20 }}></th>
                    <th>Prenda</th>
                    <th>Descripción</th>
                    <th style={{ width: 40 }}>Cant.</th>
                    <th style={{ width: 60 }}>Importe</th>
                    <th style={{ width: 90 }}>F.Entrega</th>
                    <th style={{ width: 60 }}>Hora</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingItems.map((item, idx) => (
                    <tr key={idx}
                      className={selectedPendingIdx === idx ? 'selected' : ''}
                      onClick={() => setSelectedPendingIdx(idx)}
                    >
                      <td>{idx + 1}</td>
                      <td>{item.garment_description}</td>
                      <td>{item.description}</td>
                      <td>{item.quantity}</td>
                      <td>{(item.unit_price_cents / 100).toFixed(2)}</td>
                      <td>{item.fecha_entrega || ''}</td>
                      <td>{item.hora_entrega || ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pending total */}
            <div className="ap-pending-total">
              <span>Total Prendas :</span>
              <span>{(totalPending / 100).toFixed(2)}</span>
            </div>

            {/* Action buttons */}
            <div className="ap-actions">
              <button className="ap-btn-remove" onClick={handleRemovePending}>
                Eliminar Prenda Seleccionada
              </button>
              <button className="ap-btn-accept" onClick={() => onAceptar(pendingItems)}>
                F12 Aceptar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
