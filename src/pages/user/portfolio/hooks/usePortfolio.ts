import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  API, authHeaders,
  type AccountMonitorStatus, type AccountSnapshot, type PortfolioItem, type PortfolioMonthlySnapshot,
} from '../portfolio.config';

// Cuentas del portafolio + cortes por cuenta (Rend. Mes/Año) + cierres mensuales + estado del periodo de corte (badge de comisiones)
export function usePortfolio() {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [snapshotMap, setSnapshotMap] = useState<Record<string, AccountSnapshot[]>>({});
  const [monthlySnapshots, setMonthlySnapshots] = useState<PortfolioMonthlySnapshot[]>([]);
  const [monitorMap, setMonitorMap] = useState<Record<string, AccountMonitorStatus>>({});
  const [isLoading, setIsLoading] = useState(true);

  const refetch = useCallback(async () => {
    try {
      const [accRes, monthlyRes, monitorRes] = await Promise.all([
        axios.get<PortfolioItem[]>(`${API}/financial-accounts`, authHeaders()),
        axios.get<PortfolioMonthlySnapshot[]>(`${API}/portfolio/snapshots`, authHeaders()),
        // El badge es opcional: si falla, la tabla se pinta sin él
        axios
          .get<AccountMonitorStatus[]>(`${API}/financial-accounts/monitoring/status`, authHeaders())
          .catch(() => ({ data: [] as AccountMonitorStatus[] })),
      ]);
      const accounts = accRes.data;
      setItems(accounts);
      setMonthlySnapshots(monthlyRes.data);
      setMonitorMap(Object.fromEntries(monitorRes.data.map((s) => [s.id, s])));

      const results = await Promise.all(
        accounts.map((acc) =>
          axios
            .get<AccountSnapshot[]>(`${API}/financial-accounts/${acc.id}/snapshots`, authHeaders())
            .then((r) => ({ id: acc.id, snaps: r.data }))
            .catch(() => ({ id: acc.id, snaps: [] as AccountSnapshot[] })),
        ),
      );
      const map: Record<string, AccountSnapshot[]> = {};
      results.forEach(({ id, snaps }) => { map[id] = snaps; });
      setSnapshotMap(map);
    } catch {
      toast.error('Error al cargar el portafolio');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial
  useEffect(() => { void refetch(); }, [refetch]);

  return { items, setItems, snapshotMap, monthlySnapshots, monitorMap, isLoading, refetch };
}
