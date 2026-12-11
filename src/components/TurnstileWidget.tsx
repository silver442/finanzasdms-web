import { Turnstile } from '@marsidev/react-turnstile';

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

interface TurnstileWidgetProps {
  onToken: (token: string | null) => void;
}

// Widget de Cloudflare Turnstile (hooks/useTurnstile.ts); el token se envía como `turnstileToken` al backend
export default function TurnstileWidget({ onToken }: TurnstileWidgetProps) {
  if (!SITE_KEY) {
    return <p className="text-xs text-text-muted text-center">Verificación de seguridad no configurada.</p>;
  }

  return (
    <Turnstile
      siteKey={SITE_KEY}
      options={{ theme: 'dark', language: 'es', size: 'flexible' }}
      onSuccess={onToken}
      onExpire={() => onToken(null)}
      onError={() => onToken(null)}
      className="w-full"
    />
  );
}
