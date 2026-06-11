import React from 'react';
import { BrowserRouter, Routes, Route, Link, Outlet } from 'react-router-dom';
import { 
  CalendarDays,
  Briefcase,
  ReceiptText,
  List,
  BarChart3,
  Settings,
  Building2,
  Power,
  Shirt,
  Users
} from 'lucide-react';
import Dashboard from './views/Dashboard';
import RecogerPrendas from './views/RecogerPrendas';
import EntregarPrendas from './views/EntregarPrendas';
import EntregarDetalle from './views/EntregarDetalle';
import BuscarCliente from './views/BuscarCliente';
import GestionClientes from './views/GestionClientes';
import ImpresionTicket from './views/ImpresionTicket';
import Facturacion from './views/Facturacion';
import Listados from './views/Listados';
import Estadisticas from './views/Estadisticas';
import Utilidades from './views/Utilidades';
import Empresas from './views/Empresas';
import './index.css';

function Layout() {
  return (
    <div className="app-container">
      <div className="sidebar">
        <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="sidebar-header">
            <Shirt size={28} />
            <h1>Tintorería Laredo</h1>
          </div>
        </Link>

        <nav className="sidebar-nav">
          <SidebarItem to="/" icon={<CalendarDays size={18} />} label="Procesos Diarios" />
          <SidebarItem to="/recoger" icon={<Briefcase size={18} />} label="Carga de Trabajo" />
          <SidebarItem to="/clientes" icon={<Users size={18} />} label="Consultas" />
          <SidebarItem to="/facturacion" icon={<ReceiptText size={18} />} label="Facturación" />
          <SidebarItem to="/listados" icon={<List size={18} />} label="Listados" />
          <SidebarItem to="/estadisticas" icon={<BarChart3 size={18} />} label="Estadísticas" />
          <SidebarItem to="/utilidades" icon={<Settings size={18} />} label="Utilidades" />
          <SidebarItem to="/empresas" icon={<Building2 size={18} />} label="Empresas" />
        </nav>

        <div className="sidebar-footer">
          <button className="btn-salir">
            <Power size={20} />
            Salir
          </button>
        </div>
      </div>

      <Outlet />
    </div>
  );
}

function SidebarItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link to={to} style={{ textDecoration: 'none' }}>
      <button className="sidebar-item">
        <span className="icon">{icon}</span>
        <span className="label">{label}</span>
      </button>
    </Link>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="recoger" element={<RecogerPrendas />} />
          <Route path="entregar" element={<EntregarPrendas />} />
          <Route path="entregar/detalle/:id" element={<EntregarDetalle />} />
          <Route path="buscar-cliente" element={<BuscarCliente />} />
          <Route path="clientes" element={<GestionClientes />} />
          <Route path="reimprimir" element={<ImpresionTicket />} />
          <Route path="facturacion" element={<Facturacion />} />
          <Route path="listados" element={<Listados />} />
          <Route path="estadisticas" element={<Estadisticas />} />
          <Route path="utilidades" element={<Utilidades />} />
          <Route path="empresas" element={<Empresas />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
