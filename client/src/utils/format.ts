export function formatMoneda(valor: number, moneda = 'PYG'): string {
  const simbolo = moneda === 'PYG' ? 'Gs. ' : moneda === 'USD' ? 'US$ ' : `${moneda} `;
  return `${simbolo}${new Intl.NumberFormat('es-PY', { maximumFractionDigits: 0 }).format(valor)}`;
}

export function formatFecha(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('es-PY', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatFechaHora(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('es-PY', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function todayISO(): string {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function addDaysISO(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00`);
  d.setDate(d.getDate() + dias);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
}
