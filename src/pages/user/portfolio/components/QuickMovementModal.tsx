import { useState } from 'react';
import type React from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { todayMx } from '../../../../utils/dates';
import { API, apiErrorMessage, authHeaders, formatCurrency, type PortfolioItem } from '../portfolio.config';

type MovementType = 'DEPOSIT' | 'WITHDRAW' | 'EXPENSE';

const MOVEMENT_LABEL: Record<MovementType, string> = {
  DEPOSIT: 'Depósito',
  WITHDRAW: 'Retiro',
  EXPENSE: 'Gasto',
};

interface QuickMovementModalProps {
  account: PortfolioItem;
  onSaved: () => Promise<void>;
  onClose: () => void;
}

const inputCls = 'w-full bg-surface-base border border-surface-border text-white rounded-lg px-4 py-2 focus:outline-none focus:border-brand-green';

// Registro rápido de depósito/retiro/gasto desde la tabla del portafolio
export default function QuickMovementModal({ account, onSaved, onClose }: QuickMovementModalProps) {
  const [type, setType] = useState<MovementType>('DEPOSIT');
  const [date, setDate] = useState(todayMx());
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Math.abs(parseFloat(amount) || 0);
    if (value === 0) { toast.error('El importe debe ser mayor a cero'); return; }

    setSaving(true);
    try {
      await axios.post(`${API}/financial-accounts/${account.id}/transactions`, { amount: value, type, date }, authHeaders());
      toast.success('Movimiento registrado');
      await onSaved();
      onClose();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Error al registrar el movimiento'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-surface-card/80 backdrop-blur-md border border-white/5 rounded-2xl p-6 w-full max-w-sm shadow-card"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-5">
          <div>
            <h3 className="text-white font-bold text-lg">Registrar movimiento</h3>
            <p className="text-text-secondary text-sm">{account.name} · {formatCurrency(Number(account.realValue))}</p>
          </div>
          <button onClick={onClose} className="text-text-secondary hover:text-white"><X size={20} /></button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="flex bg-surface-base rounded-lg p-1 border border-surface-border">
            {(Object.keys(MOVEMENT_LABEL) as MovementType[]).map((t) => (
              <button key={t} type="button" onClick={() => setType(t)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                  type === t
                    ? t === 'DEPOSIT' ? 'bg-brand-green text-white shadow' : 'bg-red-500 text-white shadow'
                    : 'text-text-secondary hover:text-white'
                }`}>
                {MOVEMENT_LABEL[t]}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-text-secondary text-sm font-medium mb-1">Fecha</label>
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={`${inputCls} cursor-pointer`} />
          </div>

          <div>
            <label className="block text-text-secondary text-sm font-medium mb-1">Importe (MXN)</label>
            <input type="number" step="0.01" min="0" placeholder="Ej. 1500" required autoFocus
              value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
          </div>

          <button type="submit" disabled={saving}
            className="w-full bg-brand-green hover:bg-brand-green-light disabled:opacity-50 text-white py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-brand-green/20">
            {saving ? 'Guardando...' : 'Guardar movimiento'}
          </button>
        </form>
      </div>
    </div>
  );
}
