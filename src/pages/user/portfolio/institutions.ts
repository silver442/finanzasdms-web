// Catálogo de instituciones de México para el selector de cuenta y el monograma de la tabla.
// Los colores aproximan la identidad de cada marca (no son logotipos oficiales).

export interface Institution {
  name: string;
  mark: string; // texto corto del monograma
  bg: string;
  fg: string;
}

export interface InstitutionGroup {
  label: string;
  items: Institution[];
}

export const OTHER_INSTITUTION = '__other__';

export const INSTITUTION_GROUPS: InstitutionGroup[] = [
  {
    label: 'Bancos',
    items: [
      { name: 'BBVA', mark: 'BBVA', bg: '#004481', fg: '#FFFFFF' },
      { name: 'Santander', mark: 'S', bg: '#EC0000', fg: '#FFFFFF' },
      { name: 'Banamex', mark: 'Bx', bg: '#002D72', fg: '#FFFFFF' },
      { name: 'Banorte', mark: 'BN', bg: '#EB0029', fg: '#FFFFFF' },
      { name: 'HSBC', mark: 'HSBC', bg: '#DB0011', fg: '#FFFFFF' },
      { name: 'Scotiabank', mark: 'Sb', bg: '#EC111A', fg: '#FFFFFF' },
      { name: 'Inbursa', mark: 'In', bg: '#003B7A', fg: '#FFFFFF' },
      { name: 'BanCoppel', mark: 'BC', bg: '#FFD200', fg: '#0033A0' },
      { name: 'Banco Azteca', mark: 'BA', bg: '#00A650', fg: '#FFFFFF' },
      { name: 'Hey Banco', mark: 'hey', bg: '#111111', fg: '#FFFFFF' },
      { name: 'Banregio', mark: 'R', bg: '#FF6B00', fg: '#FFFFFF' },
      { name: 'Afirme', mark: 'A', bg: '#00539B', fg: '#FFFFFF' },
      { name: 'Actinver', mark: 'Ac', bg: '#0B2B4C', fg: '#FFFFFF' },
      { name: 'Openbank', mark: 'O', bg: '#FF0049', fg: '#FFFFFF' },
      { name: 'Bineo', mark: 'b', bg: '#5B2EFF', fg: '#FFFFFF' },
    ],
  },
  {
    label: 'SOFIPOs y Fintech',
    items: [
      { name: 'Nu', mark: 'nu', bg: '#820AD1', fg: '#FFFFFF' },
      { name: 'Mercado Pago', mark: 'MP', bg: '#00B1EA', fg: '#FFFFFF' },
      { name: 'Stori', mark: 'St', bg: '#1A3C8E', fg: '#FFFFFF' },
      { name: 'Klar', mark: 'K', bg: '#0A0A0A', fg: '#FFFFFF' },
      { name: 'Ualá', mark: 'U', bg: '#3564FD', fg: '#FFFFFF' },
      { name: 'Finsus', mark: 'F', bg: '#00A3E0', fg: '#FFFFFF' },
      { name: 'Kubo Financiero', mark: 'K', bg: '#F28C00', fg: '#FFFFFF' },
      { name: 'Supertasas', mark: 'ST', bg: '#E30613', fg: '#FFFFFF' },
      { name: 'DINN', mark: 'D', bg: '#00B67A', fg: '#FFFFFF' },
      { name: 'YoTePresto', mark: 'YP', bg: '#00B5AD', fg: '#FFFFFF' },
      { name: 'RedGirasol', mark: 'RG', bg: '#F5A623', fg: '#1F2937' },
      { name: 'Doopla', mark: 'Do', bg: '#1BB3A6', fg: '#FFFFFF' },
    ],
  },
  {
    label: 'Gobierno / Deuda',
    items: [
      { name: 'CETES Directo', mark: 'C', bg: '#0B6E4F', fg: '#FFFFFF' },
    ],
  },
  {
    label: 'Casas de Bolsa / Brokers',
    items: [
      { name: 'GBM+', mark: 'GBM', bg: '#000000', fg: '#FFFFFF' },
      { name: 'Bursanet', mark: 'Bn', bg: '#003A70', fg: '#FFFFFF' },
      { name: 'Kuspit', mark: 'K', bg: '#00C2A8', fg: '#FFFFFF' },
      { name: 'Flink', mark: 'F', bg: '#6C2BD9', fg: '#FFFFFF' },
      { name: 'Interactive Brokers', mark: 'IB', bg: '#D81222', fg: '#FFFFFF' },
    ],
  },
  {
    label: 'Cripto',
    items: [
      { name: 'Bitso', mark: 'B', bg: '#00C26F', fg: '#0B1F17' },
      { name: 'Binance', mark: 'B', bg: '#F0B90B', fg: '#1E2026' },
      { name: 'Bitget', mark: 'Bg', bg: '#00F0FF', fg: '#0B1220' },
      { name: 'Bybit', mark: 'By', bg: '#F7A600', fg: '#17181E' },
      { name: 'Coinbase', mark: 'C', bg: '#0052FF', fg: '#FFFFFF' },
      { name: 'Kraken', mark: 'K', bg: '#5741D9', fg: '#FFFFFF' },
    ],
  },
];

const ALL_INSTITUTIONS = INSTITUTION_GROUPS.flatMap((g) => g.items);

const normalize = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim();

// Alias que también reconocen cuentas antiguas sin institución (se detecta por el nombre)
const ALIASES: Record<string, string> = {
  citibanamex: 'Banamex',
  cetes: 'CETES Directo',
  gbm: 'GBM+',
  'mercadopago': 'Mercado Pago',
  'nu mexico': 'Nu',
  'interactive brokers': 'Interactive Brokers',
  ibkr: 'Interactive Brokers',
  hey: 'Hey Banco',
  azteca: 'Banco Azteca',
  kubo: 'Kubo Financiero',
};

export const findInstitution = (name: string | null | undefined): Institution | undefined => {
  if (!name) return undefined;
  const key = normalize(name);
  return ALL_INSTITUTIONS.find((i) => normalize(i.name) === key);
};

// Institución del catálogo cuyo nombre (o alias) aparece como palabra en el texto, p. ej. "BBVA Débito" → BBVA
export const detectInstitution = (text: string | null | undefined): Institution | undefined => {
  if (!text) return undefined;
  const padded = ` ${normalize(text)} `;
  const candidates: [string, string][] = [
    ...ALL_INSTITUTIONS.map((i): [string, string] => [normalize(i.name), i.name]),
    ...Object.entries(ALIASES),
  ];
  // Los nombres más largos primero, para que "Hey Banco" gane a "hey"
  candidates.sort((a, b) => b[0].length - a[0].length);
  const hit = candidates.find(([needle]) => padded.includes(` ${needle} `));
  return hit ? findInstitution(hit[1]) : undefined;
};

// Institución guardada o, en cuentas antiguas, la detectada en el nombre ("BBVA Débito" → BBVA)
export const institutionOf = (account: { institution: string | null; name: string }) =>
  account.institution ?? detectInstitution(account.name)?.name ?? null;
