import { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { SlidersHorizontal, X } from 'lucide-react';
import type { LoanLevelInfo } from '../../hooks/useLoanLevels';

interface LevelUser {
  id: string;
  email: string;
  name?: string;
  level: string;
  points: number;
  creditLimit: string | number;
  currentRate: string | number;
}

export type AssignedLevel = Pick<LevelUser, 'level' | 'creditLimit' | 'currentRate'>;

interface AssignLevelModalProps {
  user: LevelUser;
  levels: LoanLevelInfo[];
  onClose: () => void;
  onAssigned: (data: AssignedLevel) => void;
}

const AUTOMATIC = '';

// [SUPER_ADMIN] Asigna un nivel manual (ej. Élite) o regresa al usuario al nivel que le toca por puntos
export default function AssignLevelModal({ user, levels, onClose, onAssigned }: AssignLevelModalProps) {
  const manualLevels = levels.filter((l) => !l.autoPromote && l.isActive);
  const current = levels.find((l) => l.level === user.level);
  const isManualNow = current?.autoPromote === false;
  const [selected, setSelected] = useState(isManualNow ? user.level : AUTOMATIC);
  const [isSaving, setIsSaving] = useState(false);
  const isUnchanged = selected === (isManualNow ? user.level : AUTOMATIC);

  const save = async () => {
    setIsSaving(true);
    try {
      const { data } = await axios.patch<AssignedLevel>(
        `${import.meta.env.VITE_API_URL}/users/${user.id}/level`,
        { level: selected || null },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } },
      );
      const name = levels.find((l) => l.level === data.level)?.name ?? data.level;
      toast.success(`${user.name ?? user.email} ahora está en ${name}`);
      onAssigned(data);
    } catch (err) {
      const msg = axios.isAxiosError<{ message?: string | string[] }>(err) ? err.response?.data?.message : undefined;
      toast.error((Array.isArray(msg) ? msg[0] : msg) ?? 'No se pudo asignar el nivel');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
      <div role="dialog" aria-modal="true" aria-label="Asignar nivel" className="bg-surface-card/80 backdrop-blur-md border border-white/5 rounded-2xl shadow-card w-full max-w-md p-5 sm:p-6">
        <div className="flex justify-between items-center gap-3 mb-4">
          <h2 className="text-xl font-bold text-text-primary flex items-center gap-3">
            <span className="bg-brand-green/10 border border-brand-green/20 rounded-xl p-2">
              <SlidersHorizontal size={20} className="text-brand-green-light" />
            </span>
            Asignar nivel
          </h2>
          <button onClick={onClose} disabled={isSaving} className="p-1 -mr-1 rounded-lg text-text-secondary hover:text-text-primary transition-colors" aria-label="Cerrar">
            <X size={24} />
          </button>
        </div>

        <p className="text-sm text-text-secondary mb-4">
          <strong className="text-white">{user.name ?? user.email}</strong> está en {current?.name ?? user.level} con {user.points.toLocaleString('es-MX')} pts.
        </p>

        <label htmlFor="assign-level" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">Nivel</label>
        <select
          id="assign-level" value={selected} onChange={(e) => setSelected(e.target.value)}
          className="w-full bg-surface-base border border-surface-border text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green transition-colors"
        >
          <option value={AUTOMATIC}>Automático (según sus puntos)</option>
          {manualLevels.map((l) => <option key={l.level} value={l.level}>{l.name} (manual)</option>)}
        </select>
        <p className="text-xs text-text-muted mt-2">
          {manualLevels.length === 0
            ? 'No hay niveles manuales activos. Créalos en Edición de Préstamos.'
            : 'Cambia de inmediato su límite y tasa. En un nivel manual ya no asciende por puntos.'}
        </p>

        <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6 pt-4 border-t border-surface-border">
          <button type="button" onClick={onClose} disabled={isSaving} className="flex-1 bg-surface-elevated hover:bg-surface-elevated/70 text-text-primary py-2.5 rounded-xl transition-all font-medium">
            Cancelar
          </button>
          <button type="button" onClick={() => void save()} disabled={isSaving || isUnchanged} className="flex-1 bg-brand-green hover:bg-brand-green-light text-white py-2.5 rounded-xl transition-all font-bold shadow-lg shadow-brand-green/20 disabled:opacity-50">
            {isSaving ? 'Guardando...' : 'Asignar'}
          </button>
        </div>
      </div>
    </div>
  );
}
