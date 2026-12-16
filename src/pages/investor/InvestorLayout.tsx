import { NavLink, Outlet } from 'react-router-dom';
import { investorModules } from '../../config/navigation';

// Contenedor de la sección Inversionista: pestañas horizontales (única navegación interna; el Sidebar solo enlaza a Cartera) + la vista activa
export default function InvestorLayout() {
  return (
    <div className="p-4 md:p-8 text-white font-sans max-w-6xl mx-auto flex flex-col gap-6">
      <nav aria-label="Secciones de inversionista" className="-mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto overflow-y-hidden overscroll-x-contain no-scrollbar">
        <div className="flex gap-1 min-w-max border-b border-surface-border">
          {/* Subrayado activo con after: dentro del enlace (sin -mb-px) para que nunca haya desborde vertical */}
          {investorModules.map(({ name, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `relative flex items-center gap-2 px-3 sm:px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:transition-colors ${
                  isActive
                    ? 'text-brand-green-light after:bg-brand-green'
                    : 'text-text-secondary hover:text-text-primary after:bg-transparent'
                }`
              }
            >
              <Icon size={16} className="shrink-0" />
              {name}
            </NavLink>
          ))}
        </div>
      </nav>
      <Outlet />
    </div>
  );
}
