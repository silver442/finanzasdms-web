// Avisa al Sidebar que cambió la cola de Validar Pagos, para refrescar el badge sin esperar al polling
export const PENDING_PAYMENTS_UPDATED_EVENT = 'pending-payments-updated';
export const notifyPendingPaymentsUpdated = () => window.dispatchEvent(new Event(PENDING_PAYMENTS_UPDATED_EVENT));
