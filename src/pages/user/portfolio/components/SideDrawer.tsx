import { useEffect, useState } from 'react';
import type React from 'react';
import { X } from 'lucide-react';

interface SideDrawerProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  // Función si el contenido necesita cerrar con animación (p. ej. al guardar)
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
  widthClass?: string;
}

const ANIMATION_MS = 300;

// Panel deslizante desde la derecha; se monta fuera de pantalla y entra en el siguiente frame para animar
export default function SideDrawer({ title, subtitle, onClose, children, widthClass = 'max-w-md' }: SideDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsOpen(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const close = () => {
    setIsOpen(false);
    setTimeout(onClose, ANIMATION_MS);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-50">
      <div
        onClick={close}
        className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
      />
      <aside
        className={`fixed inset-y-0 right-0 ${widthClass} w-full bg-surface-card border-l border-white/5 shadow-2xl flex flex-col transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <header className="flex items-start justify-between gap-4 p-5 border-b border-surface-border shadow-sm shadow-black/30">
          <div>
            <h2 className="text-xl font-bold text-white">{title}</h2>
            {subtitle && <p className="text-text-secondary text-sm mt-1">{subtitle}</p>}
          </div>
          <button onClick={close} className="text-text-secondary hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors" title="Cerrar">
            <X size={20} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-5">
          {typeof children === 'function' ? children(close) : children}
        </div>
      </aside>
    </div>
  );
}
