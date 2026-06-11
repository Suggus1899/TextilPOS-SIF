import { useEffect, useCallback } from 'react';
import { Shirt, ShoppingBasket, Printer, Power, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    switch (e.key) {
      case 'F1': e.preventDefault(); navigate('/recoger'); break;
      case 'F2': e.preventDefault(); navigate('/entregar'); break;
      case 'F3': e.preventDefault(); navigate('/reimprimir'); break;
      case 'F4': e.preventDefault(); navigate('/clientes'); break;
    }
  }, [navigate]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="main-content">
      <div className="top-actions">
        <button className="btn-3d btn-blue" onClick={() => navigate('/recoger')}>
          <div className="icon-wrapper">
            <ShoppingBasket size={48} color="#fff" strokeWidth={1.5} />
          </div>
          <div className="text-wrapper">
            <span className="f-key">F1</span>
            <span className="action-name">Carga de Trabajo</span>
          </div>
        </button>

        <button className="btn-3d btn-blue" onClick={() => navigate('/entregar')}>
          <div className="icon-wrapper">
            <Shirt size={48} color="#fff" strokeWidth={1.5} />
          </div>
          <div className="text-wrapper">
            <span className="f-key">F2</span>
            <span className="action-name">Entregar Prendas</span>
          </div>
        </button>

        <button className="btn-3d btn-blue" onClick={() => navigate('/reimprimir')}>
          <div className="icon-wrapper">
            <Printer size={48} color="#fff" strokeWidth={1.5} />
          </div>
          <div className="text-wrapper">
            <span className="f-key">F3</span>
            <span className="action-name">Reimprimir Recogida</span>
          </div>
        </button>

        <button className="btn-3d btn-blue" onClick={() => navigate('/clientes')}>
          <div className="icon-wrapper">
            <Users size={48} color="#fff" strokeWidth={1.5} />
          </div>
          <div className="text-wrapper">
            <span className="f-key">F4</span>
            <span className="action-name">Consultas</span>
          </div>
        </button>
      </div>

      {/* Bottom Circular Buttons Area */}
      <div className="bottom-actions">

        {/* Copias Button */}
        <button className="btn-circle-base" onClick={() => navigate('/utilidades')}>
          <div className="btn-copias-content">
            <div className="cd-reflection"></div>
            <div className="cd-inner">
              <div className="cd-center"></div>
            </div>
          </div>
          <span className="btn-circle-label">Utilidades</span>
        </button>

        {/* Finalizar Button */}
        <button className="btn-circle-base">
          <div className="btn-finalizar-base"></div>
          <div className="btn-finalizar-content">
            <Power size={36} color="#fff" strokeWidth={3} className="btn-finalizar-icon" />
          </div>
          <span className="btn-circle-label">Finalizar</span>
        </button>

      </div>
    </div>
  );
}
