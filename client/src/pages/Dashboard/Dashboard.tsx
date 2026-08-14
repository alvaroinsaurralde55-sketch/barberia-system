import { useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Badge, { estadoTurnoLabel, estadoTurnoTone } from '../../components/ui/Badge';
import { dashboardApi } from '../../api/endpoints';
import type { DashboardData } from '../../types';
import { formatMoneda } from '../../utils/format';
import { useNotification } from '../../components/ui/Notification';

function StatCard({ label, value, icon, accent }: { label: string; value: string; icon: string; accent: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${accent}`}>
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
          </svg>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const { error: notifyError } = useNotification();

  useEffect(() => {
    dashboardApi
      .get()
      .then(setData)
      .catch((e) => notifyError(e.response?.data?.message ?? 'Error al cargar el dashboard'))
      .finally(() => setLoading(false));
  }, [notifyError]);

  if (loading) {
    return (
      <Layout title="Dashboard">
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
        </div>
      </Layout>
    );
  }

  if (!data) return null;

  const stats = [
    { label: 'Turnos de hoy', value: String(data.estadisticas.turnosHoy), icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', accent: 'bg-sky-100 text-sky-700' },
    { label: 'Turnos pendientes', value: String(data.estadisticas.turnosPendientes), icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z', accent: 'bg-amber-100 text-amber-700' },
    { label: 'Clientes registrados', value: String(data.estadisticas.clientesRegistrados), icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z', accent: 'bg-emerald-100 text-emerald-700' },
    { label: 'Ingresos del día', value: formatMoneda(Number(data.estadisticas.ingresosHoy)), icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z', accent: 'bg-emerald-100 text-emerald-700' },
    { label: 'Ingresos del mes', value: formatMoneda(Number(data.estadisticas.ingresosMes)), icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z', accent: 'bg-brand-100 text-brand-700' }
  ];

  return (
    <Layout title="Dashboard">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card title="Próximos turnos" subtitle="Turnos activos de hoy en adelante">
            {data.proximosTurnos.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-400">No hay turnos próximos</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {data.proximosTurnos.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="flex h-10 w-14 flex-col items-center justify-center rounded-lg bg-gray-100">
                      <span className="text-sm font-bold text-gray-800">{t.horaInicio}</span>
                      <span className="text-[10px] text-gray-500">{t.horaFin}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">{t.cliente}</p>
                      <p className="truncate text-xs text-gray-500">
                        {t.servicio} · {t.barbero}
                      </p>
                    </div>
                    <Badge tone={estadoTurnoTone[t.estado]}>{estadoTurnoLabel[t.estado]}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div>
          <Card title="Servicios populares" subtitle="Más realizados">
            {data.serviciosPopulares.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-400">Aún no hay servicios realizados</p>
            ) : (
              <ul className="space-y-3">
                {data.serviciosPopulares.map((s) => (
                  <li key={s.servicioId}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-800">{s.nombre}</span>
                      <span className="text-gray-500">
                        {s.cantidad}× · {formatMoneda(s.ingreso)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                      <div
                        className="h-1.5 rounded-full bg-brand-600"
                        style={{ width: `${Math.min(100, (s.cantidad / Math.max(1, data.serviciosPopulares[0].cantidad)) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </Layout>
  );
}
