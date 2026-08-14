import { useCallback, useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { reportesApi } from '../../api/endpoints';
import { getErrorMessage } from '../../api/client';
import { useNotification } from '../../components/ui/Notification';
import type { ReporteBarbero, ReporteServicios, ReporteTurnos, ReporteVentas } from '../../types';
import { formatMoneda } from '../../utils/format';

export default function Reportes() {
  const { error: notifyError } = useNotification();

  const [periodo, setPeriodo] = useState('MES');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');

  const [ventas, setVentas] = useState<ReporteVentas | null>(null);
  const [turnos, setTurnos] = useState<ReporteTurnos | null>(null);
  const [servicios, setServicios] = useState<ReporteServicios[]>([]);
  const [barberos, setBarberos] = useState<ReporteBarbero[]>([]);
  const [loading, setLoading] = useState(true);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { periodo };
      if (periodo === 'RANGO' && desde && hasta) {
        params.desde = desde;
        params.hasta = hasta;
      }
      const [v, t, s, b] = await Promise.all([
        reportesApi.ventas(params),
        reportesApi.turnos(params),
        reportesApi.servicios(params),
        reportesApi.barberos(params)
      ]);
      setVentas(v);
      setTurnos(t);
      setServicios(s);
      setBarberos(b);
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [periodo, desde, hasta, notifyError]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <Layout title="Reportes">
      <Card title="Filtros">
        <div className="flex flex-wrap items-end gap-3">
          <Select label="Período" value={periodo} onChange={(e) => setPeriodo(e.target.value)} className="w-48">
            <option value="HOY">Hoy</option>
            <option value="SEMANA">Esta semana</option>
            <option value="MES">Este mes</option>
            <option value="RANGO">Rango personalizado</option>
          </Select>
          {periodo === 'RANGO' && (
            <>
              <Input label="Desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="w-44" />
              <Input label="Hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className="w-44" />
            </>
          )}
          <Button size="md" onClick={cargar} loading={loading}>
            Generar reporte
          </Button>
        </div>
      </Card>

      {loading ? (
        <div className="mt-6 flex justify-center py-10">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Ventas */}
          <Card title="Reporte de ventas" subtitle={ventas ? `${ventas.desde} → ${ventas.hasta}` : ''}>
            {ventas && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-gray-50 p-3 text-center">
                    <p className="text-lg font-bold text-gray-900">{ventas.cantidadVentas}</p>
                    <p className="text-xs text-gray-500">Ventas</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-3 text-center">
                    <p className="text-lg font-bold text-emerald-700">{formatMoneda(ventas.totalVendido)}</p>
                    <p className="text-xs text-gray-500">Total vendido</p>
                  </div>
                </div>
                <div className="divide-y divide-gray-100 text-sm">
                  <div className="flex justify-between py-2">
                    <span className="text-gray-600">Efectivo</span>
                    <span className="font-medium text-gray-900">{formatMoneda(ventas.efectivo)}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-gray-600">Transferencias</span>
                    <span className="font-medium text-gray-900">{formatMoneda(ventas.transferencias)}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-gray-600">Tarjetas</span>
                    <span className="font-medium text-gray-900">{formatMoneda(ventas.tarjetas)}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-gray-600">Otro</span>
                    <span className="font-medium text-gray-900">{formatMoneda(ventas.otro)}</span>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* Turnos */}
          <Card title="Reporte de turnos">
            {turnos && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-gray-50 p-3 text-center">
                  <p className="text-lg font-bold text-gray-900">{turnos.total}</p>
                  <p className="text-xs text-gray-500">Total</p>
                </div>
                <div className="rounded-lg bg-emerald-50 p-3 text-center">
                  <p className="text-lg font-bold text-emerald-700">{turnos.completados}</p>
                  <p className="text-xs text-gray-500">Completados</p>
                </div>
                <div className="rounded-lg bg-red-50 p-3 text-center">
                  <p className="text-lg font-bold text-red-600">{turnos.cancelados}</p>
                  <p className="text-xs text-gray-500">Cancelados</p>
                </div>
                <div className="rounded-lg bg-gray-50 p-3 text-center">
                  <p className="text-lg font-bold text-gray-700">{turnos.noAsistio}</p>
                  <p className="text-xs text-gray-500">No asistió</p>
                </div>
              </div>
            )}
          </Card>

          {/* Servicios */}
          <Card title="Reporte de servicios" subtitle="Servicios más realizados">
            {servicios.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-400">Sin datos en el período</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Servicio</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-gray-600">Cantidad</th>
                      <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {servicios.map((s) => (
                      <tr key={s.servicioId}>
                        <td className="px-3 py-2 font-medium text-gray-800">{s.servicio}</td>
                        <td className="px-3 py-2 text-center text-gray-600">{s.cantidad}</td>
                        <td className="px-3 py-2 text-right font-medium text-gray-900">{formatMoneda(s.ingresos)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Barberos */}
          <Card title="Reporte de barberos">
            {barberos.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-400">Sin datos en el período</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Barbero</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-gray-600">Turnos</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-gray-600">Servicios</th>
                      <th className="px-3 py-2 text-right text-xs font-semibold text-gray-600">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {barberos.map((b) => (
                      <tr key={b.barberoId}>
                        <td className="px-3 py-2 font-medium text-gray-800">{b.barbero}</td>
                        <td className="px-3 py-2 text-center text-gray-600">{b.turnosRealizados}</td>
                        <td className="px-3 py-2 text-center text-gray-600">{b.serviciosRealizados}</td>
                        <td className="px-3 py-2 text-right font-medium text-gray-900">{formatMoneda(b.ingresosGenerados)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </Layout>
  );
}
