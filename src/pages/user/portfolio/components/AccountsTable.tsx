import type React from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import InstitutionMark from './InstitutionMark';
import CommissionBadge from './CommissionBadge';
import { institutionOf } from '../institutions';
import {
  TYPE_LABEL, badgeStyle, commissionState, formatCurrency, formatPercent, isCashType,
  type AccountMonitorStatus, type AccountSnapshot, type PortfolioItem,
} from '../portfolio.config';

interface AccountsTableProps {
  items: PortfolioItem[];
  snapshotMap: Record<string, AccountSnapshot[]>;
  monitorMap: Record<string, AccountMonitorStatus>; // estado del periodo de corte (badge de comisiones)
  emptyMessage: string;
  onEdit: (item: PortfolioItem) => void;
  onDelete: (item: PortfolioItem) => void;
  header?: React.ReactNode; // título y barra de herramientas encima de la tabla
  showYearReturn?: boolean; // Rend. Año solo en Resumen; las pestañas por tipo lo ocultan
}

// Cron corre el día 1: snapshot con month=M representa el estado al inicio del mes M
const baseValueFor = (snaps: AccountSnapshot[], deposited: number, baseMonth: 'current' | 'january') => {
  const now = new Date();
  const base = snaps.find((s) => {
    const d = new Date(s.date);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === (baseMonth === 'current' ? now.getMonth() : 0);
  });
  return (base && Number(base.realValue) !== 0) ? Number(base.realValue) : deposited;
};

const returnOf = (realValue: number, baseValue: number) => (baseValue === 0 ? 0 : (realValue - baseValue) / baseValue);


function ReturnCell({ value }: { value: number | null }) {
  if (value === null) return <span className="text-text-muted text-xs">—</span>;
  const isPos = value >= 0;
  return (
    <span className={`font-bold text-xs ${isPos ? 'text-brand-green-light' : 'text-red-400'}`}>
      {isPos ? '+' : ''}{formatPercent(value)}
    </span>
  );
}

export default function AccountsTable({ items, snapshotMap, monitorMap, emptyMessage, onEdit, onDelete, header, showYearReturn = false }: AccountsTableProps) {
  const navigate = useNavigate();
  const totalDeposited = items.reduce((acc, item) => acc + Number(item.deposited), 0);
  const totalRealValue = items.reduce((acc, item) => acc + Number(item.realValue), 0);
  const totalGain = totalRealValue - totalDeposited;

  // Rendimiento agregado de las cuentas que no son corrientes (ponderado por su valor base)
  const invested = items.filter((i) => !isCashType(i.type));
  const investedValue = invested.reduce((acc, i) => acc + Number(i.realValue), 0);
  const sumBase = (baseMonth: 'current' | 'january') =>
    invested.reduce((acc, i) => acc + baseValueFor(snapshotMap[i.id] ?? [], Number(i.deposited), baseMonth), 0);
  const totalMtd = invested.length ? returnOf(investedValue, sumBase('current')) : null;
  const totalYtd = invested.length ? returnOf(investedValue, sumBase('january')) : null;

  return (
    <div className="bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card overflow-hidden">
      {header}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead>
            <tr className="bg-surface-base/80 text-text-secondary text-xs uppercase tracking-wider border-b border-surface-border">
              <th className="px-4 py-3 font-semibold">Tipo</th>
              <th className="px-4 py-3 font-semibold">Categoría</th>
              <th className="px-4 py-3 font-semibold">Institución</th>
              <th className="px-4 py-3 font-semibold text-right">Depositado</th>
              <th className="px-4 py-3 font-semibold text-right">Valor Real</th>
              <th className="px-4 py-3 font-semibold text-right">Ganancia</th>
              <th className="px-4 py-3 font-semibold text-right">Rend. Mes</th>
              {showYearReturn && <th className="px-4 py-3 font-semibold text-right">Rend. Año</th>}
              <th className="px-4 py-3 font-semibold text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {items.length === 0 ? (
              <tr>
                <td colSpan={showYearReturn ? 9 : 8} className="p-8 text-center text-text-muted">{emptyMessage}</td>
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
                const mtd = isCash ? null : returnOf(realValue, baseValueFor(snaps, deposited, 'current'));
                const ytd = isCash ? null : returnOf(realValue, baseValueFor(snaps, deposited, 'january'));
                const institution = institutionOf(item);
                const showName = !!institution && item.name !== institution;

                return (
                  // Toda la fila abre el detalle (ahí se registran los movimientos); la columna Acciones no
                  <tr key={item.id} onClick={() => navigate(`/portfolio/${item.id}`)}
                    className="hover:bg-surface-elevated/30 transition-colors cursor-pointer group">
                    <td className="px-4 py-3">
                      <span className="px-3 py-1 rounded-full text-xs font-bold border" style={badgeStyle(color)}>
                        {TYPE_LABEL[item.type] ?? item.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-text-primary">{item.category}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <InstitutionMark name={institution ?? item.name} />
                        <div>
                          <p className="font-bold text-white group-hover:text-brand-green-light transition-colors">
                            {institution ?? item.name}
                          </p>
                          {(showName || item.tag || commissionState(monitorMap[item.id])) && (
                            <p className="flex items-center gap-1.5 text-xs text-text-muted">
                              {showName && <span>{item.name}</span>}
                              {item.tag && (
                                <span className="bg-white/5 border border-white/10 text-text-secondary px-1.5 rounded-full">
                                  {item.tag}
                                </span>
                              )}
                              <CommissionBadge status={monitorMap[item.id]} />
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-text-primary">{formatCurrency(deposited)}</td>
                    <td className="px-4 py-3 text-right font-bold text-white">{formatCurrency(realValue)}</td>
                    <td className={`px-4 py-3 text-right font-medium ${isCash ? 'text-text-muted' : isPositive ? 'text-brand-green-light' : 'text-red-400'}`}>
                      {isCash ? '—' : `${isPositive ? '+' : ''}${formatCurrency(gain)}`}
                    </td>
                    <td className="px-4 py-3 text-right"><ReturnCell value={mtd} /></td>
                    {showYearReturn && <td className="px-4 py-3 text-right"><ReturnCell value={ytd} /></td>}
                    <td className="px-4 py-3 cursor-default" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-2">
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
              <tr className="bg-brand-green/[6%] border-t border-brand-green/20">
                <td colSpan={3} className="px-4 py-3 text-right font-bold text-text-primary uppercase tracking-wider">Totales:</td>
                <td className="px-4 py-3 text-right font-bold text-text-primary">{formatCurrency(totalDeposited)}</td>
                <td className="px-4 py-3 text-right font-extrabold text-white">{formatCurrency(totalRealValue)}</td>
                <td className={`px-4 py-3 text-right font-extrabold ${totalGain >= 0 ? 'text-brand-green-light' : 'text-red-400'}`}>
                  {totalGain >= 0 ? '+' : ''}{formatCurrency(totalGain)}
                </td>
                <td className="px-4 py-3 text-right"><ReturnCell value={totalMtd} /></td>
                {showYearReturn && <td className="px-4 py-3 text-right"><ReturnCell value={totalYtd} /></td>}
                <td></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
