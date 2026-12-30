import { TicketX, X } from 'lucide-react';

interface InvalidCodeModalProps {
  code: string;
  message: string;
  onFix: () => void;
  onContinueWithout: () => void;
}

// El código promocional o de referido no se pudo validar: se corrige o se continúa sin él
export default function InvalidCodeModal({ code, message, onFix, onContinueWithout }: InvalidCodeModalProps) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="invalid-code-title"
        aria-describedby="invalid-code-message"
        onKeyDown={(e) => { if (e.key === 'Escape') onFix(); }}
        className="relative bg-surface-card/80 backdrop-blur-md border border-white/5 rounded-2xl shadow-card w-full max-w-sm p-6 text-center"
      >
        <button type="button" onClick={onFix} aria-label="Cerrar" className="absolute top-4 right-4 text-text-secondary hover:text-text-primary transition-colors">
          <X size={20} />
        </button>
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
          <TicketX size={28} className="text-red-400" />
        </div>
        <h2 id="invalid-code-title" className="text-lg font-extrabold text-white mb-2">Revisa tu código</h2>
        <p id="invalid-code-message" className="text-sm text-text-primary">{message}</p>
        <p className="mt-3 inline-block max-w-full truncate bg-surface-base border border-surface-border rounded-lg px-3 py-1.5 text-sm font-mono text-text-secondary">{code}</p>
        <div className="flex flex-col gap-3 mt-6">
          <button
            type="button"
            autoFocus
            onClick={onFix}
            className="w-full bg-brand-green hover:bg-brand-green-light text-white font-bold rounded-xl py-3 transition-all shadow-lg shadow-brand-green/20"
          >
            Corregir código
          </button>
          <button
            type="button"
            onClick={onContinueWithout}
            className="w-full py-3 rounded-xl border border-surface-border text-text-primary hover:text-white transition-colors font-medium text-sm"
          >
            Continuar sin código
          </button>
        </div>
      </div>
    </div>
  );
}
