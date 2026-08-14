import { FormEvent, useCallback, useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import DataTable, { Column } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { barberosApi } from '../../api/endpoints';
import { getErrorMessage } from '../../api/client';
import { useNotification } from '../../components/ui/Notification';
import { useAuth, isAdmin } from '../../contexts/AuthContext';
import type { Barbero } from '../../types';
import { formatFecha } from '../../utils/format';

const dias = [
  { key: 'lunes', label: 'Lunes' },
  { key: 'martes', label: 'Martes' },
  { key: 'miercoles', label: 'Miércoles' },
  { key: 'jueves', label: 'Jueves' },
  { key: 'viernes', label: 'Viernes' },
  { key: 'sabado', label: 'Sábado' },
  { key: 'domingo', label: 'Domingo' }
] as const;

function horarioVacio() {
  return {
    lunes: true,
    martes: true,
    miercoles: true,
    jueves: true,
    viernes: true,
    sabado: false,
    domingo: false,
    horaInicio: '09:00',
    horaFin: '19:00'
  };
}

interface FormState {
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  especialidad: string;
  fechaIncorporacion: string;
}

export default function Barberos() {
  const { user } = useAuth();
  const admin = isAdmin(user);
  const { success, error: notifyError } = useNotification();

  const [barberos, setBarberos] = useState<Barbero[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Barbero | null>(null);
  const [form, setForm] = useState<FormState>({ nombre: '', apellido: '', telefono: '', email: '', especialidad: '', fechaIncorporacion: '' });
  const [horario, setHorario] = useState(horarioVacio());
  const [usarHorario, setUsarHorario] = useState(true);
  const [saving, setSaving] = useState(false);

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAccion, setConfirmAccion] = useState<'activar' | 'desactivar'>('desactivar');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setBarberos(await barberosApi.list({ q: q || undefined }));
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [q, notifyError]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  function openNuevo() {
    setEditando(null);
    setForm({ nombre: '', apellido: '', telefono: '', email: '', especialidad: '', fechaIncorporacion: '' });
    setHorario(horarioVacio());
    setUsarHorario(true);
    setModalOpen(true);
  }

  function openEditar(b: Barbero) {
    setEditando(b);
    setForm({
      nombre: b.nombre,
      apellido: b.apellido,
      telefono: b.telefono,
      email: b.email ?? '',
      especialidad: b.especialidad ?? '',
      fechaIncorporacion: b.fechaIncorporacion ?? ''
    });
    setHorario({
      lunes: b.horarioTrabajo?.lunes ?? true,
      martes: b.horarioTrabajo?.martes ?? true,
      miercoles: b.horarioTrabajo?.miercoles ?? true,
      jueves: b.horarioTrabajo?.jueves ?? true,
      viernes: b.horarioTrabajo?.viernes ?? true,
      sabado: b.horarioTrabajo?.sabado ?? false,
      domingo: b.horarioTrabajo?.domingo ?? false,
      horaInicio: b.horarioTrabajo?.horaInicio ?? '09:00',
      horaFin: b.horarioTrabajo?.horaFin ?? '19:00'
    });
    setUsarHorario(!!b.horarioTrabajo);
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!form.nombre.trim() || !form.apellido.trim() || !form.telefono.trim()) {
      notifyError('Complete nombre, apellido y teléfono');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        horarioTrabajo: usarHorario ? horario : null
      };
      if (editando) {
        await barberosApi.update(editando.id, payload);
        success('Barbero actualizado correctamente');
      } else {
        await barberosApi.create(payload);
        success('Barbero registrado correctamente');
      }
      setModalOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function pedirCambioEstado(b: Barbero) {
    setConfirmId(b.id);
    setConfirmAccion(b.activo ? 'desactivar' : 'activar');
    setConfirmOpen(true);
  }

  async function confirmarCambioEstado() {
    if (!confirmId) return;
    try {
      await barberosApi.setActivo(confirmId, confirmAccion === 'activar');
      success(confirmAccion === 'activar' ? 'Barbero activado' : 'Barbero desactivado');
      setConfirmOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  const columns: Column<Barbero>[] = [
    {
      key: 'nombre',
      header: 'Barbero',
      render: (b) => (
        <div>
          <p className="font-medium text-gray-900">
            {b.nombre} {b.apellido}
          </p>
          <p className="text-xs text-gray-500">{b.especialidad || b.email || b.telefono}</p>
        </div>
      )
    },
    { key: 'telefono', header: 'Teléfono', render: (b) => <span className="text-gray-600">{b.telefono}</span> },
    {
      key: 'horario',
      header: 'Horario',
      render: (b) =>
        b.horarioTrabajo ? (
          <span className="text-gray-600">
            {b.horarioTrabajo.horaInicio} - {b.horarioTrabajo.horaFin}
          </span>
        ) : (
          <span className="text-gray-400">Sin definir</span>
        )
    },
    {
      key: 'fechaIncorporacion',
      header: 'Incorporación',
      render: (b) => <span className="text-gray-600">{formatFecha(b.fechaIncorporacion)}</span>
    },
    {
      key: 'activo',
      header: 'Estado',
      render: (b) => <Badge tone={b.activo ? 'green' : 'gray'}>{b.activo ? 'Activo' : 'Inactivo'}</Badge>
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (b) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openEditar(b); }}>
            Editar
          </Button>
          {admin && (
            <Button
              variant="ghost"
              size="sm"
              className={b.activo ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'}
              onClick={(e) => { e.stopPropagation(); pedirCambioEstado(b); }}
            >
              {b.activo ? 'Desactivar' : 'Activar'}
            </Button>
          )}
        </div>
      )
    }
  ];

  return (
    <Layout title="Barberos">
      <Card
        title="Gestión de barberos"
        subtitle={`${barberos.length} barberos`}
        actions={
          admin ? (
            <Button size="sm" onClick={openNuevo}>
              + Nuevo barbero
            </Button>
          ) : undefined
        }
      >
        <div className="mb-4">
          <Input placeholder="Buscar barbero..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <DataTable columns={columns} rows={barberos} loading={loading} emptyMessage="No hay barberos registrados" />
      </Card>

      <Modal open={modalOpen} title={editando ? 'Editar barbero' : 'Nuevo barbero'} onClose={() => setModalOpen(false)} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Nombre" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            <Input label="Apellido" required value={form.apellido} onChange={(e) => setForm({ ...form, apellido: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Teléfono" required value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Especialidad" value={form.especialidad} onChange={(e) => setForm({ ...form, especialidad: e.target.value })} />
            <Input label="Fecha de incorporación" type="date" value={form.fechaIncorporacion} onChange={(e) => setForm({ ...form, fechaIncorporacion: e.target.value })} />
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <input type="checkbox" checked={usarHorario} onChange={(e) => setUsarHorario(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500" />
              Definir horario de trabajo
            </label>
            {usarHorario && (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input label="Hora de inicio" type="time" value={horario.horaInicio} onChange={(e) => setHorario({ ...horario, horaInicio: e.target.value })} />
                  <Input label="Hora de fin" type="time" value={horario.horaFin} onChange={(e) => setHorario({ ...horario, horaFin: e.target.value })} />
                </div>
                <div className="flex flex-wrap gap-3">
                  {dias.map((d) => (
                    <label key={d.key} className="flex items-center gap-1.5 text-xs text-gray-600">
                      <input
                        type="checkbox"
                        checked={horario[d.key]}
                        onChange={(e) => setHorario({ ...horario, [d.key]: e.target.checked })}
                        className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                      />
                      {d.label}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editando ? 'Guardar cambios' : 'Registrar barbero'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title={confirmAccion === 'desactivar' ? 'Desactivar barbero' : 'Activar barbero'}
        message={
          confirmAccion === 'desactivar'
            ? 'El barbero no podrá recibir nuevos turnos. Su historial se conserva. ¿Continuar?'
            : 'El barbero volverá a estar disponible para turnos. ¿Continuar?'
        }
        confirmLabel={confirmAccion === 'desactivar' ? 'Desactivar' : 'Activar'}
        danger={confirmAccion === 'desactivar'}
        onConfirm={confirmarCambioEstado}
        onCancel={() => setConfirmOpen(false)}
      />
    </Layout>
  );
}
