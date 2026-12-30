// Solo se aprueban solicitudes de México (misma regla que el backend): ignora mayúsculas, acentos y espacios
export function isMexico(country?: string | null): boolean {
  return (country ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase() === 'mexico';
}
