import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  TYPE_LABEL, badgeStyle, formatCurrency, formatPercent, isCashType,
  type AccountSnapshot, type PortfolioItem,
} from '../portfolio.config';

interface AccountsTableProps {
  items: PortfolioItem[];
  snapshotMap: Record<string, AccountSnapshot[]>;
  emptyMessage: string;
  onEdit: (item: PortfolioItem) => void;
  onDelete: (item: PortfolioItem) => void;
  onMovement: (item: PortfolioItem) => void;
}

// Cron corre el día 1: snapshot con month=M representa el estado al inicio del mes M
const computeReturn = (realValue: number, snaps: AccountSnapshot[], deposited: number, baseMonth: 'current' | 'january') => {
  const now = new Date();
  const base = snaps.find((s) => {
    const d = new Date(s.date);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === (baseMonth === 'current' ? now.getMonth() : 0);
  });
  const baseValue = (base && Number(base.realValue) !== 0) ? Number(base.realValue) : deposited;
  if (baseValue === 0) return 0;
  return (realValue - baseValue) / baseValue;
};

function ReturnCell({ value }: { value: number | null }) {
  if (value === null) return <span className="text-text-muted text-xs">—</span>;
  const isPos = value >= 0;
  return (
    <span className={`font-bold text-xs ${isPos ? 'text-brand-green-light' : 'text-red-400'}`}>
      {isPos ? '+' : ''}{formatPercent(value)}
    </span>
  );
}

export default function AccountsTable({ items, snapshotMap, emptyMessage, onEdit, onDelete, onMovement }: AccountsTableProps) {
  const totalDeposited = items.reduce((acc, item) => acc + Number(item.deposited), 0);
  const totalRealValue = items.reduce((acc, item) => acc + Number(item.realValue), 0);
  const totalGain = totalRealValue - totalDeposited;

  return (
    <div className="bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead>
            <tr className="bg-surface-base/80 text-text-primary uppercase tracking-wider border-b border-surface-border">
              <th className="p-4 font-semibold">Tipo</th>
              <th className="p-4 font-semibold">Categoría</th>
              <th className="p-4 font-semibold">Cuenta</th>
              <th className="p-4 font-semibold text-right">Depositado</th>
              <th className="p-4 font-semibold text-right">Valor Real</th>
              <th className="p-4 font-semibold text-right">Ganancia</th>
              <th className="p-4 font-semibold text-right">Rend. Mes</th>
              <th className="p-4 font-semibold text-right">Rend. Año</th>
              <th className="p-4 font-semibold text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {items.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-text-muted">{emptyMessage}</td>
              </tr>
            ) : (
              items.map((item) => {
                const isCash = isCashType(item.type);
                const deposited = Number(item.deposited);
                const realValue = Number(item.realValue);
                const gain = isCash ? 0 : realValue - deposited;
                const isPositive = gain >= 0;
                const color = item.color ?? '#10B981';
                const snaps = snapshotMap[item.id] ?? [];
                const mtd = isCash ? null : computeReturn(realValue, snaps, deposited, 'current');
                const ytd = isCash ? null : computeReturn(realValue, snaps, deposited, 'january');

                return (
                  <tr key={item.id} className="hover:bg-surface-elevated/30 transition-colors">
                    <td className="p-4">
                      <span className="px-3 py-1 rounded-full text-xs font-bold border" style={badgeStyle(color)}>
                        {TYPE_LABEL[item.type] ?? item.type}
                      </span>
                    </td>
                    <td className="p-4 text-text-primary">{item.category}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <Link to={`/portfolio/${item.id}`}
                          className="font-bold text-white hover:text-brand-green-light transition-colors">
                          {item.name}
                        </Link>
                        {item.tag && (
                          <span className="bg-white/5 border border-white/10 text-text-secondary text-xs px-2 py-0.5 rounded-full">
                            {item.tag}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-right text-text-primary">{formatCurrency(deposited)}</td>
                    <td className="p-4 text-right font-bold text-white">{formatCurrency(realValue)}</td>
                    <td className={`p-4 text-right font-medium ${isCash ? 'text-text-muted' : isPositive ? 'text-brand-green-light' : 'text-red-400'}`}>
                      {isCash ? '—' : `${isPositive ? '+' : ''}${formatCurrency(gain)}`}
                    </td>
                    <td className="p-4 text-right"><ReturnCell value={mtd} /></td>
                    <td className="p-4 text-right"><ReturnCell value={ytd} /></td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => onMovement(item)} title="Registrar movimiento"
                          className="flex items-center gap-1 text-xs font-bold text-brand-green-light border border-brand-green/30 hover:bg-brand-green/10 rounded-lg px-2 py-1 transition-colors">
                          <Plus size={13} />
                          Mov.
                        </button>
                        <button onClick={() => onEdit(item)} title="Editar"
                          className="text-text-secondary hover:text-brand-green-light transition-colors p-1 rounded hover:bg-brand-green/10">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => onDelete(item)} title="Eliminar"
                          className="text-text-secondary hover:text-red-400 transition-colors p-1 rounded hover:bg-red-500/10">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {items.length > 0 && (
            <tfoot>
              <tr className="bg-surface-base/90 border-t-2 border-surface-border">
                <td colSpan={3} className="p-4 text-right font-bold text-text-primary uppercase tracking-wider">Totales:</td>
                <td className="p-4 text-right font-bold text-text-primary">{formatCurrency(totalDeposited)}</td>
                <td className="p-4 text-right font-extrabold text-white text-lg">{formatCurrency(totalRealValue)}</td>
                <td className={`p-4 text-right font-extrabold text-lg ${totalGain >= 0 ? 'text-brand-green' : 'text-red-500'}`}>
                  {totalGain >= 0 ? '+' : ''}{formatCurrency(totalGain)}
                </td>
                <td colSpan={3}></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
