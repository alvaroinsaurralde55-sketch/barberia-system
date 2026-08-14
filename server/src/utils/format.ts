export function formatMoneda(valor: number | string, moneda = 'PYG'): string {
  const numero = typeof valor === 'string' ? parseFloat(valor) : valor;
  const simbolo = moneda === 'PYG' ? 'Gs. ' : moneda === 'USD' ? 'US$ ' : `${moneda} `;
  return `${simbolo}${new Intl.NumberFormat('es-PY', { maximumFractionDigits: numero % 1 === 0 ? 0 : 2 }).format(numero)}`;
}

export function todayLocal(): string {
  const hoy = new Date();
  const offset = hoy.getTimezoneOffset();
  return new Date(hoy.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function startOfDay(fecha: Date | string): Date {
  const d = typeof fecha === 'string' ? new Date(`${fecha}T00:00:00`) : new Date(fecha);
  return d;
}

export function endOfDay(fecha: Date | string): Date {
  const d = typeof fecha === 'string' ? new Date(`${fecha}T23:59:59.999`) : new Date(fecha);
  d.setHours(23, 59, 59, 999);
  return d;
}
