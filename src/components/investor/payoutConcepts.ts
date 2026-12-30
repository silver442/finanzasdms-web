// Explicaciones de cada monto de un reparto (Calendario del inversionista y Repartos del SUPER_ADMIN)
export const PAYOUT_CONCEPTS = {
  principal: 'La parte del dinero prestado que regresa con esta cuota, según el porcentaje aportado al préstamo.',
  netInterest: 'La ganancia por prestar, ya con la comisión de Cashi descontada.',
  commission: 'Lo que cobra Cashi, solo sobre el interés. Ya está descontada del interés neto: no se vuelve a restar del total.',
  total: 'Lo que recibe el inversionista en su cartera: capital + interés neto.',
} as const;
