const DEVICE_ID_KEY = 'cashi_device_id';

let cached: string | null = null; // respaldo si localStorage no está disponible

// crypto.randomUUID solo existe en contextos seguros (https o localhost), no al probar por IP de la red local
function newUuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

/** Identificador persistente de este navegador: se genera una sola vez y sobrevive al cierre de sesión. */
export function getDeviceId(): string {
  if (cached) return cached;
  try {
    cached = localStorage.getItem(DEVICE_ID_KEY);
    if (!cached) {
      cached = newUuid();
      localStorage.setItem(DEVICE_ID_KEY, cached);
    }
  } catch {
    cached ??= newUuid();
  }
  return cached;
}
