import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

// Datos de localStorage.user que el servidor puede cambiar con la sesión abierta
const SYNCED_FIELDS = ['role', 'level', 'points', 'creditLimit', 'currentRate'] as const;

// El rol, el nivel y los puntos pueden cambiar en el servidor (p. ej. solicitud de inversionista aprobada,
// pago validado o premio por referido): se reflejan en localStorage.user y se avisa al Sidebar. Devuelve el rol vigente (null si falla).
export async function syncRoleFromServer(): Promise<string | null> {
  try {
    const { data } = await axios.get<Partial<Record<(typeof SYNCED_FIELDS)[number], unknown>>>(`${API}/users/me`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    const role = data.role;
    if (typeof role !== 'string' || !role) return null;
    const user = JSON.parse(localStorage.getItem('user') ?? '{}') as Record<string, unknown>;
    const changed = SYNCED_FIELDS.filter((f) => data[f] !== undefined && data[f] !== user[f]);
    if (changed.length > 0) {
      localStorage.setItem('user', JSON.stringify({ ...user, ...Object.fromEntries(changed.map((f) => [f, data[f]])) }));
      window.dispatchEvent(new Event('user-flags-updated'));
    }
    return role;
  } catch {
    return null;
  }
}
