import type { ReactNode } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';

interface DangerConfirmModalProps {
  title: string;
  confirmLabel: string;
  loadingLabel?: string;
  isSubmitting: boolean;
  /** Deshabilita el botón de confirmar (p. ej. hasta escribir una palabra de seguridad). */
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children: ReactNode;
}

// Confirmación de acciones destructivas (borrar moneda, reiniciar portafolio, eliminar nivel, eliminar suscripción)
export default function DangerConfirmModal({ title, confirmLabel, loadingLabel = 'Procesando...', isSubmitting, confirmDisabled = false, onConfirm, onClose, children }: DangerConfirmModalProps) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
      <div role="alertdialog" aria-modal="true" aria-label={title} className="bg-surface-card/80 backdrop-blur-md rounded-2xl border border-white/5 shadow-card w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain p-5 sm:p-6">
        <div className="flex justify-between items-center gap-3 mb-4">
          <h2 className="text-xl font-bold text-text-primary flex items-center gap-3">
            <span className="bg-red-500/10 border border-red-500/20 rounded-xl p-2">
              <AlertTriangle size={20} className="text-red-400" />
            </span>
            {title}
          </h2>
          <button onClick={onClose} disabled={isSubmitting} className="p-1 -mr-1 rounded-lg text-text-secondary hover:text-text-primary transition-colors" aria-label="Cerrar">
            <X size={24} />
          </button>
        </div>

        <div className="space-y-3 text-sm text-text-secondary">{children}</div>

        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 mt-6 pt-4 border-t border-surface-border">
          <button type="button" onClick={onClose} disabled={isSubmitting} className="flex-1 bg-surface-elevated hover:bg-surface-elevated text-text-primary py-2.5 rounded-xl transition-all font-medium">
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting || confirmDisabled}
            className="flex-1 bg-red-600 hover:bg-red-500 text-white py-2.5 rounded-xl transition-all font-bold shadow-lg shadow-red-600/20 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? <><Loader2 size={16} className="animate-spin" /> {loadingLabel}</> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
