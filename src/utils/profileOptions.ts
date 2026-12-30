// Opciones y límites del perfil personal: los comparten Mi Perfil y la solicitud de préstamo
export const HOUSING_OPTIONS = ['Propia', 'Rentada', 'Familiar'];
export const MARITAL_OPTIONS = ['Soltero/a', 'Casado/a', 'Unión libre', 'Divorciado/a', 'Viudo/a'];
// Mismos límites que valida el backend
export const MAX_MONTHLY_AMOUNT = 1_000_000;
export const MIN_AGE = 18;
export const MAX_AGE = 100;

const MEXICO_STATES = [
  'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche',
  'Chiapas', 'Chihuahua', 'Ciudad de México', 'Coahuila de Zaragoza',
  'Colima', 'Durango', 'Estado de México', 'Guanajuato', 'Guerrero',
  'Hidalgo', 'Jalisco', 'Michoacán de Ocampo', 'Morelos', 'Nayarit',
  'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro', 'Quintana Roo',
  'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas',
  'Tlaxcala', 'Veracruz de Ignacio de la Llave', 'Yucatán', 'Zacatecas',
];

const COLOMBIA_DEPARTMENTS = [
  'Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bogotá D.C.', 'Bolívar',
  'Boyacá', 'Caldas', 'Caquetá', 'Casanare', 'Cauca', 'Cesar', 'Chocó',
  'Córdoba', 'Cundinamarca', 'Guainía', 'Guaviare', 'Huila', 'La Guajira',
  'Magdalena', 'Meta', 'Nariño', 'Norte de Santander', 'Putumayo', 'Quindío',
  'Risaralda', 'San Andrés y Providencia', 'Santander', 'Sucre', 'Tolima',
  'Valle del Cauca', 'Vaupés', 'Vichada',
];

export const COUNTRIES = ['México', 'Colombia', 'Otro'];

// Datos personales guardados en el usuario (GET /users/me)
export interface SavedProfile {
  phone?: string | null;
  income?: string | number | null;
  expenses?: string | number | null;
  housingStatus?: string | null;
  state?: string | null;
  country?: string | null;
  age?: number | null;
  maritalStatus?: string | null;
  employer?: string | null;
  jobTitle?: string | null;
  hasCreditCard?: boolean | null;
  clabe?: string | null;
}

export function monthlyAmountError(value: string): string | null {
  if (value === '') return null;
  const n = Number(value);
  if (isNaN(n)) return 'Ingresa un monto válido';
  if (n < 0) return 'No puede ser negativo';
  if (n > MAX_MONTHLY_AMOUNT) return 'El máximo es $1,000,000 MXN';
  return null;
}

export function ageError(value: string): string | null {
  const n = Number(value);
  return value === '' || (n >= MIN_AGE && n <= MAX_AGE) ? null : `Debe estar entre ${MIN_AGE} y ${MAX_AGE} años`;
}

// null = el estado se captura como texto libre
export function stateOptionsFor(country: string): string[] | null {
  if (country === 'México') return MEXICO_STATES;
  if (country === 'Colombia') return COLOMBIA_DEPARTMENTS;
  return null;
}

export function stateLabelFor(country: string): string {
  if (country === 'Colombia') return 'Departamento';
  if (country === 'Otro') return 'Estado / Región';
  return 'Estado';
}
