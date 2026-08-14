import { FormEvent, useCallback, useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import DataTable, { Column } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Input, Textarea } from '../../components/ui/Input';
import { serviciosApi } from '../../api/endpoints';
import { getErrorMessage } from '../../api/client';
import { useNotification } from '../../components/ui/Notification';
import { useAuth, isAdmin } from '../../contexts/AuthContext';
import type { Servicio } from '../../types';
import { formatMoneda } from '../../utils/format';

const vacio = { nombre: '', descripcion: '', precio: '', duracionMinutos: '30' };

export default function Servicios() {
  const { user } = useAuth();
  const admin = isAdmin(user);
  const { success, error: notifyError } = useNotification();

  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Servicio | null>(null);
  const [form, setForm] = useState(vacio);
  const [saving, setSaving] = useState(false);

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAccion, setConfirmAccion] = useState<'activar' | 'desactivar'>('desactivar');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setServicios(await serviciosApi.list({ q: q || undefined }));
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
    setForm(vacio);
    setModalOpen(true);
  }

  function openEditar(s: Servicio) {
    setEditando(s);
    setForm({ nombre: s.nombre, descripcion: s.descripcion ?? '', precio: String(s.precio), duracionMinutos: String(s.duracionMinutos) });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!form.nombre.trim()) {
      notifyError('El nombre del servicio es obligatorio');
      return;
    }
    const precio = Number(form.precio);
    const duracion = Number(form.duracionMinutos);
    if (Number.isNaN(precio) || precio < 0) {
      notifyError('Ingrese un precio válido (no negativo)');
      return;
    }
    if (Number.isNaN(duracion) || duracion < 5) {
      notifyError('La duración mínima es de 5 minutos');
      return;
    }
    setSaving(true);
    try {
      const payload = { nombre: form.nombre, descripcion: form.descripcion, precio, duracionMinutos: duracion };
      if (editando) {
        await serviciosApi.update(editando.id, payload);
        success('Servicio actualizado correctamente');
      } else {
        await serviciosApi.create(payload);
        success('Servicio creado correctamente');
      }
      setModalOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function pedirCambioEstado(s: Servicio) {
    setConfirmId(s.id);
    setConfirmAccion(s.activo ? 'desactivar' : 'activar');
    setConfirmOpen(true);
  }

  async function confirmarCambioEstado() {
    if (!confirmId) return;
    try {
      await serviciosApi.setActivo(confirmId, confirmAccion === 'activar');
      success(confirmAccion === 'activar' ? 'Servicio activado' : 'Servicio desactivado');
      setConfirmOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  const columns: Column<Servicio>[] = [
    {
      key: 'nombre',
      header: 'Servicio',
      render: (s) => (
        <div>
          <p className="font-medium text-gray-900">{s.nombre}</p>
          {s.descripcion && <p className="max-w-xs truncate text-xs text-gray-500">{s.descripcion}</p>}
        </div>
      )
    },
    { key: 'precio', header: 'Precio', render: (s) => <span className="font-medium text-gray-900">{formatMoneda(s.precio)}</span> },
    {
      key: 'duracionMinutos',
      header: 'Duración',
      render: (s) => <span className="text-gray-600">{s.duracionMinutos} min</span>
    },
    {
      key: 'activo',
      header: 'Estado',
      render: (s) => <Badge tone={s.activo ? 'green' : 'gray'}>{s.activo ? 'Activo' : 'Inactivo'}</Badge>
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (s) => (
        <div className="flex gap-1">
          {admin && (
            <>
              <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openEditar(s); }}>
                Editar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className={s.activo ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'}
                onClick={(e) => { e.stopPropagation(); pedirCambioEstado(s); }}
              >
                {s.activo ? 'Desactivar' : 'Activar'}
              </Button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <Layout title="Servicios">
      <Card
        title="Gestión de servicios"
        subtitle={`${servicios.length} servicios`}
        actions={
          admin ? (
            <Button size="sm" onClick={openNuevo}>
              + Nuevo servicio
            </Button>
          ) : undefined
        }
      >
        <div className="mb-4">
          <Input placeholder="Buscar servicio..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <DataTable columns={columns} rows={servicios} loading={loading} emptyMessage="No hay servicios registrados" />
      </Card>

      <Modal open={modalOpen} title={editando ? 'Editar servicio' : 'Nuevo servicio'} onClose={() => setModalOpen(false)} size="md">
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Nombre" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          <Textarea label="Descripción" rows={3} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Precio (Gs.)" type="number" min={0} required value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} />
            <Input label="Duración (minutos)" type="number" min={5} required value={form.duracionMinutos} onChange={(e) => setForm({ ...form, duracionMinutos: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editando ? 'Guardar cambios' : 'Crear servicio'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title={confirmAccion === 'desactivar' ? 'Desactivar servicio' : 'Activar servicio'}
        message={
          confirmAccion === 'desactivar'
            ? 'El servicio no podrá usarse en nuevos turnos. ¿Continuar?'
            : 'El servicio volverá a estar disponible. ¿Continuar?'
        }
        confirmLabel={confirmAccion === 'desactivar' ? 'Desactivar' : 'Activar'}
        danger={confirmAccion === 'desactivar'}
        onConfirm={confirmarCambioEstado}
        onCancel={() => setConfirmOpen(false)}
      />
    </Layout>
  );
}
