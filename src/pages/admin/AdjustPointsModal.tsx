import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Star, X } from 'lucide-react';

interface PointsUser {
  id: string;
  email: string;
  name: string | null;
  points: number;
}

export interface AdjustedPoints {
  points: number;
  level: string;
  creditLimit: string | number;
  currentRate: string | number;
}

interface AdjustPointsModalProps {
  user: PointsUser;
  onClose: () => void;
  onAdjusted: (data: AdjustedPoints) => void;
}

const MAX_POINTS = 1_000_000;
const inputCls = 'w-full bg-surface-base border border-surface-border text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green transition-colors placeholder:text-text-muted/60';
const labelCls = 'block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1';

// [SUPER_ADMIN] Fija los puntos totales de un usuario; el backend recalcula nivel, límite y tasa
export default function AdjustPointsModal({ user, onClose, onAdjusted }: AdjustPointsModalProps) {
  const [points, setPoints] = useState(String(user.points));
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const newPoints = Number(points);
  const isValidPoints = points.trim() !== '' && Number.isInteger(newPoints) && newPoints >= 0 && newPoints <= MAX_POINTS;
  const canSave = isValidPoints && newPoints !== user.points && reason.trim() !== '' && !isSaving;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setIsSaving(true);
    try {
      const { data } = await axios.patch<AdjustedPoints>(
        `${import.meta.env.VITE_API_URL}/admin/users/${user.id}/points`,
        { points: newPoints, reason: reason.trim() },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } },
      );
      toast.success(`${user.name || user.email} ahora tiene ${data.points.toLocaleString('es-MX')} pts`);
      onAdjusted(data);
    } catch (err) {
      const msg = axios.isAxiosError<{ message?: string | string[] }>(err) ? err.response?.data?.message : undefined;
      toast.error((Array.isArray(msg) ? msg[0] : msg) ?? 'No se pudieron ajustar los puntos');
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
      <form
        onSubmit={(e) => void save(e)}
        role="dialog"
        aria-modal="true"
        aria-label="Ajustar puntos"
        className="bg-surface-card/80 backdrop-blur-md border border-white/5 rounded-2xl shadow-card w-full max-w-md p-5 sm:p-6"
      >
        <div className="flex justify-between items-center gap-3 mb-4">
          <h2 className="text-xl font-bold text-text-primary flex items-center gap-3">
            <span className="bg-brand-green/10 border border-brand-green/20 rounded-xl p-2">
              <Star size={20} className="text-brand-green-light" />
            </span>
            Ajustar puntos
          </h2>
          <button type="button" onClick={onClose} disabled={isSaving} className="p-1 -mr-1 rounded-lg text-text-secondary hover:text-text-primary transition-colors" aria-label="Cerrar">
            <X size={24} />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 bg-surface-base/60 border border-surface-border rounded-xl px-4 py-3 mb-4">
          <span className="text-sm text-text-secondary">Puntos actuales</span>
          <span className="text-xl font-extrabold text-white">{user.points.toLocaleString('es-MX')} pts</span>
        </div>

        <label htmlFor="adjust-points" className={labelCls}>Nuevos puntos totales</label>
        <input
          id="adjust-points" type="number" inputMode="numeric" min={0} max={MAX_POINTS} step={1} required autoFocus
          value={points} onChange={(e) => setPoints(e.target.value)} disabled={isSaving} className={inputCls}
        />
        <p className="text-xs text-text-muted mt-2 mb-4">
          Su nivel, límite y tasa se recalculan al guardar. Un nivel manual (ej. Élite) no cambia.
        </p>

        <label htmlFor="adjust-reason" className={labelCls}>Motivo del ajuste</label>
        <textarea
          id="adjust-reason" rows={3} maxLength={500} required
          value={reason} onChange={(e) => setReason(e.target.value)} disabled={isSaving}
          placeholder='Ej. "Cuota pagada desde Cartera Activa"' className={`${inputCls} resize-none`}
        />

        <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6 pt-4 border-t border-surface-border">
          <button type="button" onClick={onClose} disabled={isSaving} className="flex-1 bg-surface-elevated hover:bg-surface-elevated/70 text-text-primary py-2.5 rounded-xl transition-all font-medium">
            Cancelar
          </button>
          <button type="submit" disabled={!canSave} className="flex-1 bg-brand-green hover:bg-brand-green-light text-white py-2.5 rounded-xl transition-all font-bold shadow-lg shadow-brand-green/20 disabled:opacity-50">
            {isSaving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}
