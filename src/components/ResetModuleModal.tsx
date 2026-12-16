import { useState, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import DangerConfirmModal from './DangerConfirmModal';

const CONFIRM_WORD = 'REINICIAR';

interface ResetModuleModalProps {
  title: string;
  /** Qué datos se borran de forma permanente. */
  items: string[];
  /** Aviso adicional en amarillo (p. ej. suscripciones compartidas). */
  warning?: ReactNode;
  isSubmitting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

// Reinicio de un módulo completo: exige escribir REINICIAR para habilitar el botón rojo
export default function ResetModuleModal({ title, items, warning, isSubmitting, onConfirm, onClose }: ResetModuleModalProps) {
  const [typed, setTyped] = useState('');
  const isConfirmed = typed.trim() === CONFIRM_WORD;

  return (
    <DangerConfirmModal
      title={title}
      confirmLabel="Reiniciar"
      loadingLabel="Reiniciando..."
      isSubmitting={isSubmitting}
      confirmDisabled={!isConfirmed}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <p>Se borrarán de forma permanente:</p>
      <ul className="list-disc pl-5 space-y-1">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
      {warning && (
        <div className="flex items-start gap-2 bg-yellow-500/10 border border-yellow-500/20 text-yellow-300 rounded-lg px-3 py-2.5">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <div>{warning}</div>
        </div>
      )}
      <label className="block">
        <span>Escribe <span className="font-bold text-text-primary">{CONFIRM_WORD}</span> para confirmar</span>
        <input
          type="text"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && isConfirmed && !isSubmitting) onConfirm(); }}
          disabled={isSubmitting}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          placeholder={CONFIRM_WORD}
          className="mt-2 w-full bg-surface-base/60 border border-surface-border text-text-primary rounded-lg px-3 py-2 focus:outline-none focus:border-red-500/60 placeholder:text-text-muted/50"
        />
      </label>
      <p className="text-red-300">Esta acción no se puede deshacer.</p>
    </DangerConfirmModal>
  );
}

// Botón discreto del encabezado (mismo estilo que "Reiniciar portafolio" de Inversiones Cripto)
export function ResetModuleButton({ label, title, onClick }: { label: string; title: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 flex items-center justify-center gap-1.5 text-sm font-medium text-red-400/70 hover:text-red-400 border border-transparent hover:border-red-500/20 hover:bg-red-500/10 rounded-xl transition-colors p-2 sm:px-3 whitespace-nowrap"
      title={title}
      aria-label={label}
    >
      <RotateCcw size={16} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
