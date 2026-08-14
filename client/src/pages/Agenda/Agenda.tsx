import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Button from '../../components/ui/Button';
import { estadoTurnoLabel } from '../../components/ui/Badge';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { turnosApi, clientesApi, barberosApi, serviciosApi } from '../../api/endpoints';
import { getErrorMessage } from '../../api/client';
import { useNotification } from '../../components/ui/Notification';
import type { Barbero, Cliente, Servicio, Turno } from '../../types';
import { addDaysISO, formatMoneda, todayISO } from '../../utils/format';

const estadosDisponibles = ['PENDIENTE', 'CONFIRMADO', 'EN_ESPERA', 'EN_ATENCION', 'COMPLETADO', 'CANCELADO', 'NO_ASISTIO'];

const HORA_INICIO = 8;
const HORA_FIN = 21;

interface FormTurno {
  clienteId: string;
  barberoId: string;
  servicioId: string;
  fecha: string;
  horaInicio: string;
  estado: string;
  observaciones: string;
}

export default function Agenda() {
  const { success, error: notifyError } = useNotification();

  const [vista, setVista] = useState<'dia' | 'semana'>('dia');
  const [fecha, setFecha] = useState(todayISO());
  const [barberoFiltro, setBarberoFiltro] = useState('');

  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [barberos, setBarberos] = useState<Barbero[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Turno | null>(null);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [form, setForm] = useState<FormTurno>({ clienteId: '', barberoId: '', servicioId: '', fecha: todayISO(), horaInicio: '09:00', estado: 'PENDIENTE', observaciones: '' });
  const [saving, setSaving] = useState(false);

  const [cancelarId, setCancelarId] = useState<string | null>(null);

  const cargarDatosBase = useCallback(async () => {
    try {
      setBarberos(await barberosApi.list({ activo: 'true' }));
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }, [notifyError]);

  const cargarTurnos = useCallback(async () => {
    setLoading(true);
    try {
      const hasta = vista === 'semana' ? addDaysISO(fecha, 6) : fecha;
      const data = await turnosApi.list({ desde: fecha, hasta, barberoId: barberoFiltro || undefined });
      setTurnos(data);
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [fecha, vista, barberoFiltro, notifyError]);

  useEffect(() => {
    cargarDatosBase();
  }, [cargarDatosBase]);

  useEffect(() => {
    cargarTurnos();
  }, [cargarTurnos]);

  async function openNuevo() {
    setEditando(null);
    setForm({ clienteId: '', barberoId: barberoFiltro || '', servicioId: '', fecha, horaInicio: '09:00', estado: 'PENDIENTE', observaciones: '' });
    setModalOpen(true);
    try {
      const [c, s] = await Promise.all([clientesApi.list({ activo: 'true' }), serviciosApi.list({ activo: 'true' })]);
      setClientes(c);
      setServicios(s);
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  async function openEditar(t: Turno) {
    setEditando(t);
    setForm({ clienteId: t.clienteId, barberoId: t.barberoId, servicioId: t.servicioId, fecha: t.fecha, horaInicio: t.horaInicio, estado: t.estado, observaciones: t.observaciones ?? '' });
    setModalOpen(true);
    try {
      const [c, s] = await Promise.all([clientesApi.list({ activo: 'true' }), serviciosApi.list({ activo: 'true' })]);
      setClientes(c);
      setServicios(s);
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!form.clienteId || !form.barberoId || !form.servicioId || !form.fecha || !form.horaInicio) {
      notifyError('Complete cliente, barbero, servicio, fecha y hora');
      return;
    }
    setSaving(true);
    try {
      if (editando) {
        await turnosApi.update(editando.id, { ...form });
        success('Turno actualizado correctamente');
      } else {
        await turnosApi.create({ ...form });
        success('Turno creado correctamente');
      }
      setModalOpen(false);
      cargarTurnos();
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function confirmarCancelar() {
    if (!cancelarId) return;
    try {
      await turnosApi.cancelar(cancelarId);
      success('El turno fue cancelado');
      setCancelarId(null);
      cargarTurnos();
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  const turnosPorDia = useMemo(() => {
    const dias = Array.from({ length: 7 }, (_, i) => addDaysISO(fecha, i));
    return dias.map((d) => ({
      fecha: d,
      turnos: turnos
        .filter((t) => t.fecha === d)
        .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))
    }));
  }, [turnos, fecha]);

  function moverDia(delta: number) {
    setFecha(addDaysISO(fecha, delta));
  }

  function barberosDelDia(barberoId: string) {
    return turnos.filter((t) => t.barberoId === barberoId);
  }

  return (
    <Layout title="Agenda">
      <Card
        title="Agenda de turnos"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-gray-300 p-0.5">
              {(['dia', 'semana'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setVista(v)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${vista === v ? 'bg-brand-700 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                  {v === 'dia' ? 'Día' : 'Semana'}
                </button>
              ))}
            </div>
            <Button size="sm" onClick={openNuevo}>
              + Nuevo turno
            </Button>
          </div>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => moverDia(-1)}>
            ← Anterior
          </Button>
          <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="w-44" />
          <Button variant="secondary" size="sm" onClick={() => { setFecha(todayISO()); }}>
            Hoy
          </Button>
          <Button variant="secondary" size="sm" onClick={() => moverDia(1)}>
            Siguiente →
          </Button>
          <Select value={barberoFiltro} onChange={(e) => setBarberoFiltro(e.target.value)} className="w-52">
            <option value="">Todos los barberos</option>
            {barberos.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nombre} {b.apellido}
              </option>
            ))}
          </Select>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
          </div>
        ) : vista === 'dia' ? (
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              {barberos
                .filter((b) => !barberoFiltro || b.id === barberoFiltro)
                .map((b) => {
                  const turnosB = barberosDelDia(b.id);
                  return (
                    <div key={b.id} className="mb-4">
                      <div className="mb-1 flex items-center justify-between rounded-t-lg bg-gray-100 px-3 py-2">
                        <span className="text-sm font-semibold text-gray-800">
                          {b.nombre} {b.apellido}
                        </span>
                        <span className="text-xs text-gray-500">
                          {b.horarioTrabajo?.horaInicio} - {b.horarioTrabajo?.horaFin}
                        </span>
                      </div>
                      <div className="relative rounded-b-lg border border-gray-200" style={{ height: (HORA_FIN - HORA_INICIO) * 44 }}>
                        {/* Grid de horas */}
                        {Array.from({ length: HORA_FIN - HORA_INICIO + 1 }, (_, i) => HORA_INICIO + i).map((h) => (
                          <div
                            key={h}
                            className="absolute left-0 right-0 border-t border-gray-100"
                            style={{ top: (h - HORA_INICIO) * 44 }}
                          >
                            <span className="absolute -top-2 left-1 text-[10px] text-gray-400">{String(h).padStart(2, '0')}:00</span>
                          </div>
                        ))}
                        {/* Turnos */}
                        {turnosB.map((t) => {
                          const [hi, mi] = t.horaInicio.split(':').map(Number);
                          const [hf, mf] = t.horaFin.split(':').map(Number);
                          const top = ((hi * 60 + mi - HORA_INICIO * 60) / 60) * 44;
                          const height = Math.max(30, ((hf * 60 + mf - (hi * 60 + mi)) / 60) * 44);
                          return (
                            <button
                              key={t.id}
                              onClick={() => openEditar(t)}
                              className="absolute left-12 right-2 overflow-hidden rounded-md border px-2 py-1 text-left transition-shadow hover:shadow-md"
                              style={{
                                top,
                                height,
                                backgroundColor: t.estado === 'COMPLETADO' ? '#ecfdf5' : t.estado === 'CANCELADO' || t.estado === 'NO_ASISTIO' ? '#f3f4f6' : t.estado === 'EN_ATENCION' ? '#f5eee9' : t.estado === 'CONFIRMADO' ? '#eff6ff' : '#fefce8',
                                borderColor: t.estado === 'COMPLETADO' ? '#a7f3d0' : t.estado === 'CANCELADO' || t.estado === 'NO_ASISTIO' ? '#e5e7eb' : t.estado === 'EN_ATENCION' ? '#d9c4b1' : t.estado === 'CONFIRMADO' ? '#bfdbfe' : '#fde68a'
                              }}
                            >
                              <p className="truncate text-xs font-semibold text-gray-800">
                                {t.horaInicio} · {t.cliente ?? '-'}
                              </p>
                              <p className="truncate text-[11px] text-gray-600">{t.servicio ?? ''}</p>
                              {height > 40 && (
                                <p className="truncate text-[10px] text-gray-500">
                                  {formatMoneda(t.precio)} · {estadoTurnoLabel[t.estado]}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              {barberos.length === 0 && <p className="py-8 text-center text-sm text-gray-400">No hay barberos activos</p>}
            </div>
          </div>
        ) : (
          // Vista semana
          <div className="overflow-x-auto">
            <div className="grid min-w-[900px] grid-cols-7 gap-2">
              {turnosPorDia.map(({ fecha: d, turnos: t }) => (
                <div key={d} className="rounded-lg border border-gray-200">
                  <div className="border-b border-gray-100 bg-gray-50 px-2 py-2 text-center">
                    <p className="text-xs font-semibold text-gray-800">
                      {new Date(`${d}T00:00:00`).toLocaleDateString('es-PY', { weekday: 'short' })}
                    </p>
                    <p className="text-[11px] text-gray-500">{d.slice(8)}/{d.slice(5, 7)}</p>
                  </div>
                  <div className="max-h-[420px] space-y-1 overflow-y-auto p-1.5">
                    {t.length === 0 ? (
                      <p className="py-4 text-center text-[11px] text-gray-300">Sin turnos</p>
                    ) : (
                      t.map((turno) => (
                        <button
                          key={turno.id}
                          onClick={() => openEditar(turno)}
                          className="block w-full rounded-md border px-2 py-1.5 text-left transition-colors hover:bg-gray-50"
                          style={{
                            backgroundColor: turno.estado === 'COMPLETADO' ? '#ecfdf5' : turno.estado === 'CANCELADO' || turno.estado === 'NO_ASISTIO' ? '#f3f4f6' : turno.estado === 'EN_ATENCION' ? '#f5eee9' : turno.estado === 'CONFIRMADO' ? '#eff6ff' : '#fefce8',
                            borderColor: turno.estado === 'COMPLETADO' ? '#a7f3d0' : turno.estado === 'CANCELADO' || turno.estado === 'NO_ASISTIO' ? '#e5e7eb' : turno.estado === 'EN_ATENCION' ? '#d9c4b1' : turno.estado === 'CONFIRMADO' ? '#bfdbfe' : '#fde68a'
                          }}
                        >
                          <p className="text-[11px] font-semibold text-gray-800">
                            {turno.horaInicio} · {turno.cliente ?? '-'}
                          </p>
                          <p className="truncate text-[10px] text-gray-600">{turno.servicio}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Modal crear/editar turno */}
      <Modal open={modalOpen} title={editando ? 'Editar turno' : 'Nuevo turno'} onClose={() => setModalOpen(false)} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select label="Cliente" required value={form.clienteId} onChange={(e) => setForm({ ...form, clienteId: e.target.value })}>
              <option value="">Seleccionar cliente...</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} {c.apellido}
                </option>
              ))}
            </Select>
            <Select label="Barbero" required value={form.barberoId} onChange={(e) => setForm({ ...form, barberoId: e.target.value })}>
              <option value="">Seleccionar barbero...</option>
              {barberos.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nombre} {b.apellido}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select label="Servicio" required value={form.servicioId} onChange={(e) => setForm({ ...form, servicioId: e.target.value })}>
              <option value="">Seleccionar servicio...</option>
              {servicios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre} — {formatMoneda(s.precio)} ({s.duracionMinutos} min)
                </option>
              ))}
            </Select>
            <Select label="Estado" value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
              {estadosDisponibles.map((e) => (
                <option key={e} value={e}>
                  {estadoTurnoLabel[e]}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Fecha" type="date" required value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
            <Input label="Hora de inicio" type="time" required value={form.horaInicio} onChange={(e) => setForm({ ...form, horaInicio: e.target.value })} />
          </div>
          <Textarea label="Observaciones" rows={3} value={form.observaciones} onChange={(e) => setForm({ ...form, observaciones: e.target.value })} />
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            {editando && (
              <>
                <Button type="button" variant="danger" onClick={() => { setCancelarId(editando.id); setModalOpen(false); }}>
                  Cancelar turno
                </Button>
                <Button
                  type="button"
                  variant="success"
                  onClick={async () => {
                    try {
                      await turnosApi.cambiarEstado(editando.id, 'COMPLETADO');
                      success('Turno completado. Puede registrar el pago en Ventas.');
                      setModalOpen(false);
                      cargarTurnos();
                    } catch (e) {
                      notifyError(getErrorMessage(e));
                    }
                  }}
                >
                  Completar turno
                </Button>
              </>
            )}
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editando ? 'Guardar cambios' : 'Crear turno'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!cancelarId}
        title="Cancelar turno"
        message="El turno será marcado como cancelado. ¿Desea continuar?"
        confirmLabel="Cancelar turno"
        danger
        onConfirm={confirmarCancelar}
        onCancel={() => setCancelarId(null)}
      />
    </Layout>
  );
}
