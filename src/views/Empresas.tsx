import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface CompanyConfig {
  razon_social: string;
  nif: string;
  direccion: string;
  poblacion: string;
  provincia: string;
  cp: string;
  telefono: string;
  movil: string;
  fax: string;
  email: string;
  web: string;
  num_empleados: string;
  moneda: string;
  pais: string;
}

const defaultConfig: CompanyConfig = {
  razon_social: 'Tintorería Laredo S.L.',
  nif: 'B12345678',
  direccion: '',
  poblacion: 'Laredo',
  provincia: 'Cantabria',
  cp: '39770',
  telefono: '',
  movil: '',
  fax: '',
  email: '',
  web: '',
  num_empleados: '1',
  moneda: 'EUR',
  pais: 'España',
};

type EmpTab = 'general' | 'impresion' | 'ticket';

const FONT_TYPES = ['Normal', 'Negrita', 'Grande', 'Grande Negrita', 'Doble Ancho'];

export default function Empresas() {
  const [tab, setTab] = useState<EmpTab>('general');
  const [form, setForm] = useState<CompanyConfig>(defaultConfig);
  const [saved, setSaved] = useState(false);
  const [impLines, setImpLines] = useState(Array.from({ length: 6 }, () => ({ font: 'Normal', text: '' })));
  const [ticketLines, setTicketLines] = useState(Array.from({ length: 6 }, () => ({ font: 'Normal', text: '' })));
  const [printLogo, setPrintLogo] = useState(false);
  const [printQR, setPrintQR] = useState(true);
  const [numCopias, setNumCopias] = useState('1');
  const [margenIzq, setMargenIzq] = useState('0');

  const loadConfig = async () => {
    try {
      const response = await invoke('get_company_config') as { success: boolean; data: Record<string, string> };
      if (response.success && response.data) {
        setForm(prev => ({ ...prev, ...response.data }));
      }
    } catch { /* ignore */ }
  };

  useEffect(() => { loadConfig(); }, []);

  const handleSave = async () => {
    try {
      const config: Record<string, string> = { ...form };
      const response = await invoke('update_company_config', { config }) as { success: boolean; error?: string };
      if (response.success) { setSaved(true); setTimeout(() => setSaved(false), 3000); }
      else alert(`Error: ${response.error}`);
    } catch { /* ignore */ }
  };

  const updateImpLine = (idx: number, field: 'font' | 'text', val: string) =>
    setImpLines(prev => prev.map((l, i) => i === idx ? { ...l, [field]: val } : l));
  const updateTicketLine = (idx: number, field: 'font' | 'text', val: string) =>
    setTicketLines(prev => prev.map((l, i) => i === idx ? { ...l, [field]: val } : l));

  const f = (key: keyof CompanyConfig) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="main-content">
      <div className="view-container">
        <div className="view-title">Datos de la Empresa</div>

        {/* Tabs */}
        <div className="empresa-tabs">
          {(['general', 'impresion', 'ticket'] as EmpTab[]).map(t => (
            <button key={t} className={`empresa-tab${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>
              {t === 'general' ? 'General' : t === 'impresion' ? 'Impresión' : 'Ticket'}
            </button>
          ))}
        </div>

        {/* GENERAL */}
        {tab === 'general' && (
          <div className="empresa-form" style={{ marginTop: 12 }}>
            <div className="form-field span-2">
              <label>Razón Social</label>
              <input value={form.razon_social} onChange={f('razon_social')} />
            </div>
            <div className="form-field">
              <label>NIF / CIF</label>
              <input value={form.nif} onChange={f('nif')} />
            </div>
            <div className="form-field">
              <label>Teléfono</label>
              <input value={form.telefono} onChange={f('telefono')} />
            </div>
            <div className="form-field">
              <label>Móvil</label>
              <input value={form.movil} onChange={f('movil')} />
            </div>
            <div className="form-field">
              <label>Fax</label>
              <input value={form.fax} onChange={f('fax')} />
            </div>
            <div className="form-field span-2">
              <label>Dirección</label>
              <input value={form.direccion} onChange={f('direccion')} />
            </div>
            <div className="form-field">
              <label>C.P.</label>
              <input value={form.cp} onChange={f('cp')} />
            </div>
            <div className="form-field">
              <label>Población</label>
              <input value={form.poblacion} onChange={f('poblacion')} />
            </div>
            <div className="form-field">
              <label>Provincia</label>
              <input value={form.provincia} onChange={f('provincia')} />
            </div>
            <div className="form-field">
              <label>País</label>
              <input value={form.pais} onChange={f('pais')} />
            </div>
            <div className="form-field">
              <label>Email</label>
              <input value={form.email} onChange={f('email')} />
            </div>
            <div className="form-field">
              <label>Web</label>
              <input value={form.web} onChange={f('web')} />
            </div>
            <div className="form-field">
              <label>Nº Empleados</label>
              <input type="number" min="1" value={form.num_empleados} onChange={f('num_empleados')} />
            </div>
            <div className="form-field">
              <label>Moneda</label>
              <select value={form.moneda} onChange={f('moneda')}>
                <option value="EUR">EUR — Euro</option>
                <option value="USD">USD — Dólar</option>
                <option value="GBP">GBP — Libra</option>
              </select>
            </div>

            {/* Logo */}
            <div className="form-field span-2" style={{ alignItems: 'center' }}>
              <label>Logo empresa</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="logo-placeholder"><span>Logo</span></div>
                <button className="rp-btn-fecha">📁 Examinar...</button>
              </div>
            </div>
          </div>
        )}

        {/* IMPRESION */}
        {tab === 'impresion' && (
          <div style={{ padding: '12px 0' }}>
            <p style={{ fontSize: '0.78rem', fontWeight: 'bold', color: '#1e3d78', marginBottom: 6 }}>
              Cabecera del ticket de impresión:
            </p>
            <div className="ticket-lines">
              {impLines.map((line, i) => (
                <div key={i} className="ticket-line-row">
                  <span style={{ width: 24, fontSize: '0.75rem', color: '#1e3d78', fontWeight: 'bold' }}>{i + 1}</span>
                  <select value={line.font} onChange={e => updateImpLine(i, 'font', e.target.value)}>
                    {FONT_TYPES.map(ft => <option key={ft}>{ft}</option>)}
                  </select>
                  <input value={line.text} onChange={e => updateImpLine(i, 'text', e.target.value)} placeholder={`Línea ${i + 1}`} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 20, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <label className="params-check"><input type="checkbox" checked={printLogo} onChange={e => setPrintLogo(e.target.checked)} /> Imprimir logo</label>
              <label className="params-check"><input type="checkbox" checked={printQR} onChange={e => setPrintQR(e.target.checked)} /> Imprimir QR</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 'bold', color: '#1e3d78' }}>Margen izquierdo:</span>
                <input type="number" min="0" value={margenIzq} onChange={e => setMargenIzq(e.target.value)}
                  style={{ width: 52, padding: '3px 6px', border: '1px solid #88b0d8', borderRadius: 3, fontSize: '0.8rem' }} />
              </div>
            </div>
          </div>
        )}

        {/* TICKET */}
        {tab === 'ticket' && (
          <div style={{ padding: '12px 0' }}>
            <p style={{ fontSize: '0.78rem', fontWeight: 'bold', color: '#1e3d78', marginBottom: 6 }}>
              Pie del ticket de recogida / entrega:
            </p>
            <div className="ticket-lines">
              {ticketLines.map((line, i) => (
                <div key={i} className="ticket-line-row">
                  <span style={{ width: 24, fontSize: '0.75rem', color: '#1e3d78', fontWeight: 'bold' }}>{i + 1}</span>
                  <select value={line.font} onChange={e => updateTicketLine(i, 'font', e.target.value)}>
                    {FONT_TYPES.map(ft => <option key={ft}>{ft}</option>)}
                  </select>
                  <input value={line.text} onChange={e => updateTicketLine(i, 'text', e.target.value)} placeholder={`Línea ${i + 1}`} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 20, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 'bold', color: '#1e3d78' }}>Nº copias:</span>
                <input type="number" min="1" max="5" value={numCopias} onChange={e => setNumCopias(e.target.value)}
                  style={{ width: 52, padding: '3px 6px', border: '1px solid #88b0d8', borderRadius: 3, fontSize: '0.8rem' }} />
              </div>
            </div>
          </div>
        )}

        {saved && (
          <p style={{ textAlign: 'center', color: '#16a34a', fontWeight: 'bold', fontSize: '0.9rem', marginTop: 8 }}>
            Datos guardados correctamente
          </p>
        )}

        <div className="footer-btn-row" style={{ justifyContent: 'center', marginTop: '14px' }}>
          <button className="btn-footer green" onClick={handleSave}>Guardar</button>
          <button className="btn-footer red" onClick={loadConfig}>Cancelar</button>
        </div>
      </div>
    </div>
  );
}
