import { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Copy, Gift, Link2 } from 'lucide-react';

const REGISTER_URL = 'https://cashi.dev/register';

// GET /referrals/me
interface ReferralSummary {
  canRefer: boolean;
  referralCode: string | null;
  referralsCount: number;
  pointsEarned: number;
  pointsPerReferral: number;
}

async function copy(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error('No se pudo copiar');
  }
}

// Invitación a amigos: solo aparece cuando el usuario ya liquidó al menos un préstamo (canRefer)
export default function ReferralCard() {
  const [summary, setSummary] = useState<ReferralSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    axios.get<ReferralSummary>(`${import.meta.env.VITE_API_URL}/referrals/me`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    })
      .then(({ data }) => { if (!cancelled) setSummary(data); })
      .catch(() => { /* no crítico: la tarjeta no se muestra */ });
    return () => { cancelled = true; };
  }, []);

  if (!summary?.canRefer || !summary.referralCode) return null;

  const { referralCode, referralsCount, pointsEarned, pointsPerReferral } = summary;
  const link = `${REGISTER_URL}?ref=${referralCode}`;

  return (
    <section className="bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card p-5 flex flex-col lg:flex-row lg:items-center gap-4">
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <span className="bg-brand-green/10 border border-brand-green/20 rounded-xl p-2 shrink-0">
          <Gift size={20} className="text-brand-green-light" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text-primary">
            Invita a un amigo y gana +{pointsPerReferral} pts cuando liquide su primer préstamo en tiempo y forma.
          </p>
          <p className="text-xs text-text-muted mt-1">
            {referralsCount} {referralsCount === 1 ? 'referido' : 'referidos'} · {pointsEarned} pts ganados
          </p>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row gap-2 lg:shrink-0">
        <button
          type="button"
          onClick={() => void copy(referralCode, 'Código copiado')}
          title="Copiar código"
          className="inline-flex items-center justify-center gap-2 bg-surface-base border border-surface-border hover:border-brand-green/40 rounded-xl px-4 py-2 font-mono font-bold tracking-wider text-brand-green-light transition-colors"
        >
          {referralCode} <Copy size={14} />
        </button>
        <button
          type="button"
          onClick={() => void copy(link, 'Enlace de invitación copiado')}
          title={link}
          className="inline-flex items-center justify-center gap-2 bg-brand-green hover:bg-brand-green-light text-white font-bold rounded-xl px-4 py-2 text-sm transition-all shadow-lg shadow-brand-green/20"
        >
          <Link2 size={16} /> Copiar enlace
        </button>
      </div>
    </section>
  );
}
