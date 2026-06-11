import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Settings, Printer, AlignLeft, AlignRight, Copy, Trash2, Package } from 'lucide-react';

interface GarmentType {
  id: string;
  category: string;
  name: string;
  base_price_cents: number;
  description: string | null;
}

interface GarmentForm {
  category: string;
  name: string;
  base_price_cents: number;
  description: string;
}

const emptyForm: GarmentForm = { category: '', name: '', base_price_cents: 0, description: '' };

type Section = 'menu' | 'params' | 'impresoras' | 'cabecera' | 'pie' | 'prendas' | 'copias' | 'eliminar';

const MENU_ITEMS: { key: Section; label: string; icon: React.ReactNode }[] = [
  { key: 'params',    label: 'Parámetros\nGenerales',      icon: <Settings size={26} color="white" /> },
  { key: 'impresoras',label: 'Config.\nImpresoras',        icon: <Printer size={26} color="white" /> },
  { key: 'cabecera',  label: 'Cabecera\nTicket',           icon: <AlignLeft size={26} color="white" /> },
  { key: 'pie',       label: 'Pie de\nTicket',             icon: <AlignRight size={26} color="white" /> },
  { key: 'prendas',   label: 'Tipos de\nPrenda',           icon: <Package size={26} color="white" /> },
  { key: 'copias',    label: 'Copias',                     icon: <Copy size={26} color="white" /> },
  { key: 'eliminar',  label: 'Eliminar\nRecogida',         icon: <Trash2 size={26} color="white" /> },
];

const FONT_TYPES = ['Normal', 'Negrita', 'Grande', 'Grande Negrita', 'Doble Ancho'];

const PARAMS_CHECKS = [
  'Recogida guiada', 'Facturación automática en entrega', 'Impresión automática al facturar',
  'Avisar prendas no recogidas', 'Control de stock', 'Mostrar foto en recogida',
  'Permitir precios manuales', 'IVA incluido en precio', 'Redondear importes',
  'Solicitar observaciones en entrega', 'Mostrar alerta de cumpleaños', 'Numeración automática',
];

export default function Utilidades() {
  const [section, setSection] = useState<Section>('menu');
  const [garments, setGarments] = useState<GarmentType[]>([]);
  const [selected, setSelected] = useState<GarmentType | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState<GarmentForm>(emptyForm);
  const [params, setParams] = useState<Record<string, boolean>>({});
  const [ticketLines, setTicketLines] = useState(Array.from({ length: 8 }, () => ({ font: 'Normal', text: '' })));
  const [pieLines, setPieLines] = useState(Array.from({ length: 8 }, () => ({ font: 'Normal', text: '' })));
  const [impCom1, setImpCom1] = useState('COM3'); const [impBaud1, setImpBaud1] = useState('19200');
  const [impCom2, setImpCom2] = useState('COM4'); const [impBaud2, setImpBaud2] = useState('19200');
  const [impCorte1, setImpCorte1] = useState(true); const [impLogo1, setImpLogo1] = useState(false);
  const [elimUser, setElimUser] = useState(''); const [elimCod, setElimCod] = useState('');
  const [elimConcepto, setElimConcepto] = useState(''); const [elimNum, setElimNum] = useState('');

  const loadGarments = async () => {
    try {
      const r = await invoke('list_garment_types') as { success: boolean; data: GarmentType[] };
      if (r.success) setGarments(r.data);
    } catch { /* ignore */ }
  };

  useEffect(() => { loadGarments(); }, []);

  const handleNew = () => { setEditMode(false); setForm(emptyForm); setShowModal(true); };
  const handleEdit = () => {
    if (!selected) return;
    setEditMode(true);
    setForm({ category: selected.category, name: selected.name, base_price_cents: selected.base_price_cents, description: selected.description || '' });
    setShowModal(true);
  };
  const handleSave = async () => {
    try {
      if (editMode && selected) {
        await invoke('update_garment_type', { input: { id: selected.id, ...form, description: form.description || null } });
      } else {
        await invoke('create_garment_type', { input: { ...form, description: form.description || null } });
      }
      setShowModal(false); loadGarments();
    } catch { /* ignore */ }
  };
  const handleDelete = async () => {
    if (!selected || !confirm(`¿Eliminar "${selected.name}"?`)) return;
    try { await invoke('delete_garment_type', { id: selected.id }); setSelected(null); loadGarments(); } catch { /* ignore */ }
  };

  const updateTicketLine = (idx: number, field: 'font' | 'text', val: string) => {
    setTicketLines(prev => prev.map((l, i) => i === idx ? { ...l, [field]: val } : l));
  };
  const updatePieLine = (idx: number, field: 'font' | 'text', val: string) => {
    setPieLines(prev => prev.map((l, i) => i === idx ? { ...l, [field]: val } : l));
  };

  const goBack = () => setSection('menu');

  return (
    <div className="main-content">
      <div className="view-container">

        {section !== 'menu' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
            <button className="rp-btn-fecha" onClick={goBack} style={{ padding: '5px 14px' }}>← Utilidades</button>
            <span className="view-title" style={{ margin: 0 }}>
              {MENU_ITEMS.find(m => m.key === section)?.label.replace('\n', ' ') ?? ''}
            </span>
          </div>
        )}

        {section === 'menu' && (
          <>
            <div className="view-title">Utilidades</div>
            <div className="util-grid">
              {MENU_ITEMS.map(item => (
                <button key={item.key} className="util-icon-btn" onClick={() => setSection(item.key)}>
                  <div className="util-icon">{item.icon}</div>
                  <span style={{ whiteSpace: 'pre-line' }}>{item.label}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {section === 'params' && (
          <div className="params-grid">
            {PARAMS_CHECKS.map(c => (
              <label key={c} className="params-check">
                <input type="checkbox"
                  checked={!!params[c]}
                  onChange={e => setParams(p => ({ ...p, [c]: e.target.checked }))} />
                {c}
              </label>
            ))}
            <div style={{ gridColumn: 'span 3', display: 'flex', gap: 12, marginTop: 8 }}>
              <button className="rp-btn-cobrar" style={{ width: 120 }} onClick={() => alert('Guardado')}>Guardar</button>
              <button className="rp-btn-eliminar" style={{ width: 120 }} onClick={goBack}>Cancelar</button>
            </div>
          </div>
        )}

        {section === 'impresoras' && (
          <div className="config-section" style={{ padding: 16 }}>
            {[
              { label: 'Impresora Ticket 1', com: impCom1, setCom: setImpCom1, baud: impBaud1, setBaud: setImpBaud1, corte: impCorte1, setCorte: setImpCorte1, logo: impLogo1, setLogo: setImpLogo1 },
              { label: 'Impresora Ticket 2', com: impCom2, setCom: setImpCom2, baud: impBaud2, setBaud: setImpBaud2, corte: impCorte1, setCorte: setImpCorte1, logo: impLogo1, setLogo: setImpLogo1 },
            ].map((imp, i) => (
              <div key={i} className="config-card" style={{ marginBottom: 12 }}>
                <div className="config-row"><strong>{imp.label}</strong></div>
                <div className="config-row"><label>Puerto COM:</label>
                  <select value={imp.com} onChange={e => imp.setCom(e.target.value)} style={{ padding: '3px 6px', border: '1px solid #88b0d8', borderRadius: 3 }}>
                    {['COM1','COM2','COM3','COM4','COM5','COM6'].map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div className="config-row"><label>Baudrate:</label>
                  <select value={imp.baud} onChange={e => imp.setBaud(e.target.value)} style={{ padding: '3px 6px', border: '1px solid #88b0d8', borderRadius: 3 }}>
                    {['9600','19200','38400','115200'].map(b => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div className="config-row">
                  <label className="params-check"><input type="checkbox" checked={imp.corte} onChange={e => imp.setCorte(e.target.checked)} /> No tiene corte</label>
                  <label className="params-check" style={{ marginLeft: 16 }}><input type="checkbox" checked={imp.logo} onChange={e => imp.setLogo(e.target.checked)} /> Imprimir logo</label>
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="rp-btn-cobrar" style={{ width: 120 }} onClick={() => alert('Guardado')}>Guardar</button>
              <button className="rp-btn-eliminar" style={{ width: 120 }} onClick={goBack}>Cancelar</button>
            </div>
          </div>
        )}

        {section === 'cabecera' && (
          <div style={{ padding: 12 }}>
            <div className="ticket-lines">
              {ticketLines.map((line, i) => (
                <div key={i} className="ticket-line-row">
                  <span style={{ width: 24, fontSize: '0.75rem', color: '#1e3d78', fontWeight: 'bold' }}>{i + 1}</span>
                  <select value={line.font} onChange={e => updateTicketLine(i, 'font', e.target.value)}>
                    {FONT_TYPES.map(f => <option key={f}>{f}</option>)}
                  </select>
                  <input value={line.text} onChange={e => updateTicketLine(i, 'text', e.target.value)} placeholder={`Línea ${i + 1}`} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
              <button className="rp-btn-cobrar" style={{ width: 120 }} onClick={() => alert('Guardado')}>Guardar</button>
              <button className="rp-btn-eliminar" style={{ width: 120 }} onClick={goBack}>Cancelar</button>
            </div>
          </div>
        )}

        {section === 'pie' && (
          <div style={{ padding: 12 }}>
            <div className="ticket-lines">
              {pieLines.map((line, i) => (
                <div key={i} className="ticket-line-row">
                  <span style={{ width: 24, fontSize: '0.75rem', color: '#1e3d78', fontWeight: 'bold' }}>{i + 1}</span>
                  <select value={line.font} onChange={e => updatePieLine(i, 'font', e.target.value)}>
                    {FONT_TYPES.map(f => <option key={f}>{f}</option>)}
                  </select>
                  <input value={line.text} onChange={e => updatePieLine(i, 'text', e.target.value)} placeholder={`Línea ${i + 1}`} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
              <button className="rp-btn-cobrar" style={{ width: 120 }} onClick={() => alert('Guardado')}>Guardar</button>
              <button className="rp-btn-eliminar" style={{ width: 120 }} onClick={goBack}>Cancelar</button>
            </div>
          </div>
        )}

        {section === 'prendas' && (
          <div style={{ flex: 1, display: 'flex', gap: '12px', marginTop: '8px', minHeight: 0 }}>
            <div className="data-table-container" style={{ flex: 1 }}>
              <table className="data-table">
                <thead><tr><th>Categoría</th><th>Nombre</th><th>Precio Base</th><th>Descripción</th></tr></thead>
                <tbody>
                  {garments.map(g => (
                    <tr key={g.id} className={selected?.id === g.id ? 'selected' : ''} onClick={() => setSelected(g)} onDoubleClick={() => { setSelected(g); handleEdit(); }}>
                      <td>{g.category}</td><td>{g.name}</td>
                      <td>{(g.base_price_cents / 100).toFixed(2)} €</td>
                      <td>{g.description || ''}</td>
                    </tr>
                  ))}
                  {garments.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', color: '#999', padding: '20px' }}>Sin tipos de prenda registrados</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="clientes-sidebar">
              <button className="btn-action-side" onClick={handleNew}>Nuevo</button>
              <button className="btn-action-side" onClick={handleEdit}>Modificar</button>
              <button className="btn-action-side danger" onClick={handleDelete}>Eliminar</button>
            </div>
          </div>
        )}

        {section === 'copias' && (
          <div className="config-section" style={{ padding: 16 }}>
            <div className="config-card">
              <div className="config-row"><label>Destino:</label>
                <input style={{ flex: 1, padding: '4px 8px', border: '1px solid #88b0d8', borderRadius: 3 }} placeholder="C:\Copias\" />
                <button className="rp-btn-fecha" style={{ marginLeft: 8 }}>📁 Examinar</button>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 16, justifyContent: 'center' }}>
                <button className="rp-btn-cobrar" style={{ width: 140 }} onClick={() => alert('Copia realizada (simulada)')}>
                  💾 Copiar
                </button>
                <button className="rp-btn-guardar" style={{ width: 140 }} onClick={() => alert('Restauración (simulada)')}>
                  📂 Restaurar
                </button>
              </div>
            </div>
          </div>
        )}

        {section === 'eliminar' && (
          <div className="config-section" style={{ padding: 16 }}>
            <div className="config-card">
              <p style={{ color: '#dc2626', fontWeight: 'bold', fontSize: '0.85rem', marginBottom: 12 }}>
                ⚠️ Esta operación eliminará permanentemente la recogida seleccionada y no se puede deshacer.
              </p>
              {[
                { label: 'Usuario:', val: elimUser, set: setElimUser },
                { label: 'Código:', val: elimCod, set: setElimCod, type: 'password' },
                { label: 'Concepto:', val: elimConcepto, set: setElimConcepto },
                { label: 'Nº Recogida:', val: elimNum, set: setElimNum },
              ].map(f => (
                <div key={f.label} className="config-row" style={{ marginBottom: 8 }}>
                  <label style={{ width: 100, fontWeight: 'bold', fontSize: '0.8rem', color: '#1e3d78' }}>{f.label}</label>
                  <input type={f.type || 'text'} value={f.val} onChange={e => f.set(e.target.value)}
                    style={{ flex: 1, padding: '5px 8px', border: '1px solid #88b0d8', borderRadius: 3 }} />
                </div>
              ))}
              <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                <button className="rp-btn-eliminar" style={{ flex: 1 }} onClick={() => alert('Eliminación procesada (simulada)')}>
                  Eliminar Recogida
                </button>
                <button className="rp-btn-guardar" style={{ flex: 1 }} onClick={goBack}>Cancelar</button>
              </div>
            </div>
          </div>
        )}

        {/* Modal for new/edit garment type */}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-box" onClick={e => e.stopPropagation()}>
              <h3>{editMode ? 'Modificar Tipo de Prenda' : 'Nuevo Tipo de Prenda'}</h3>
              <div className="clientes-form" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div className="form-field"><label>Categoría</label>
                  <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} /></div>
                <div className="form-field"><label>Nombre</label>
                  <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-field"><label>Precio Base (€)</label>
                  <input type="number" step="0.01" value={(form.base_price_cents / 100).toFixed(2)}
                    onChange={e => setForm({ ...form, base_price_cents: Math.round(parseFloat(e.target.value || '0') * 100) })} /></div>
                <div className="form-field"><label>Descripción</label>
                  <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              </div>
              <div className="footer-btn-row" style={{ justifyContent: 'center', marginTop: '16px' }}>
                <button className="btn-footer green" onClick={handleSave}>Guardar</button>
                <button className="btn-footer red" onClick={() => setShowModal(false)}>Cancelar</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
