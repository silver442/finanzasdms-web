import { findInstitution } from '../institutions';

interface InstitutionMarkProps {
  name: string;
  size?: number;
}

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

// Monograma con los colores de la institución; las desconocidas usan iniciales en gris
export default function InstitutionMark({ name, size = 28 }: InstitutionMarkProps) {
  const inst = findInstitution(name);
  const mark = inst?.mark ?? initials(name);
  const bg = inst?.bg ?? '#334155';
  const fg = inst?.fg ?? '#E2E8F0';
  // Ajusta la letra para que marcas de 3-4 caracteres (BBVA, HSBC) quepan
  const fontSize = mark.length >= 4 ? 9 : mark.length === 3 ? 11 : 14;

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label={name} className="shrink-0">
      <rect width="32" height="32" rx="8" fill={bg} />
      <rect x="0.5" y="0.5" width="31" height="31" rx="7.5" fill="none" stroke="white" strokeOpacity="0.12" />
      <text x="16" y="16" textAnchor="middle" dominantBaseline="central" fill={fg}
        fontSize={fontSize} fontWeight={800} fontFamily="inherit" letterSpacing={mark.length >= 3 ? -0.3 : 0}>
        {mark}
      </text>
    </svg>
  );
}
