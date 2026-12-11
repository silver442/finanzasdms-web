import { useCallback, useState } from 'react';

// Estado del widget de Turnstile. Los tokens son de un solo uso: `reset()` tras cada error del backend
// vuelve a montar el widget (vía `widgetKey`) y genera un token nuevo.
export function useTurnstile() {
  const [token, setToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const reset = useCallback(() => {
    setToken(null);
    setWidgetKey((k) => k + 1);
  }, []);
  return { token, setToken, widgetKey, reset };
}
