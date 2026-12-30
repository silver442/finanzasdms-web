import { useState } from 'react';
import { Loader2, SendHorizontal } from 'lucide-react';
import { MAX_SUPPORT_MESSAGE_LENGTH } from './supportTypes';

interface MessageComposerProps {
  placeholder: string;
  onSend: (content: string) => Promise<boolean>; // false = falló: se conserva el texto
  autoFocus?: boolean;
}

export default function MessageComposer({ placeholder, onSend, autoFocus }: MessageComposerProps) {
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const content = text.trim();

  const send = async () => {
    if (!content || isSending) return;
    setIsSending(true);
    const ok = await onSend(content);
    if (ok) setText('');
    setIsSending(false);
  };

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); void send(); }}
      className="flex items-end gap-2 p-3 border-t border-surface-border shrink-0"
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // Enter envía; Shift+Enter hace salto de línea
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); }
        }}
        readOnly={isSending} autoFocus={autoFocus} rows={2} maxLength={MAX_SUPPORT_MESSAGE_LENGTH}
        placeholder={placeholder} aria-label={placeholder}
        className="flex-1 min-w-0 resize-none bg-surface-base border border-surface-border focus:border-brand-green text-white text-base sm:text-sm rounded-xl px-3 py-2 focus:outline-none transition-colors placeholder:text-text-muted"
      />
      <button
        type="submit" disabled={!content || isSending} title="Enviar" aria-label="Enviar mensaje"
        className="shrink-0 w-11 h-11 flex items-center justify-center rounded-xl bg-brand-green hover:bg-brand-green-light text-white transition-all disabled:opacity-40"
      >
        {isSending ? <Loader2 size={18} className="animate-spin" /> : <SendHorizontal size={18} />}
      </button>
    </form>
  );
}
