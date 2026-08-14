import { FormEvent, useCallback, useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import DataTable, { Column } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { clientesApi } from '../../api/endpoints';
import { getErrorMessage } from '../../api/client';
import { useNotification } from '../../components/ui/Notification';
import { useAuth, isAdmin } from '../../contexts/AuthContext';
import type { Cliente } from '../../types';
import { formatFecha, formatMoneda } from '../../utils/format';

interface ClienteDetalleLocal {
  id: string;
  nombre: string;
  apellido: string;
  cedula: string;
  telefono: string;
  email: string;
  fechaNacimiento: string | null;
  observaciones: string;
  activo: boolean;
  createdAt: string;
  historialTurnos: Array<{ id: string; fecha: string; horaInicio: string; servicio: string; barbero: string; precio: number; estado: string }>;
  ventas: Array<{ id: string; total: number; formaPago: string; estado: string; fecha: string; items: number }>;
  totalGastado: number;
  serviciosRealizados: number;
}

const vacio = { nombre: '', apellido: '', cedula: '', telefono: '', email: '', fechaNacimiento: '', observaciones: '' };

export default function Clientes() {
  const { user } = useAuth();
  const admin = isAdmin(user);
  const { success, error: notifyError } = useNotification();

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [filtroActivo, setFiltroActivo] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [form, setForm] = useState(vacio);
  const [saving, setSaving] = useState(false);

  const [detalle, setDetalle] = useState<ClienteDetalleLocal | null>(null);
  const [detalleOpen, setDetalleOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAccion, setConfirmAccion] = useState<'activar' | 'desactivar'>('desactivar');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await clientesApi.list({ q: q || undefined, activo: filtroActivo || undefined });
      setClientes(data);
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [q, filtroActivo, notifyError]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  function openNuevo() {
    setEditando(null);
    setForm(vacio);
    setModalOpen(true);
  }

  function openEditar(c: Cliente) {
    setEditando(c);
    setForm({
      nombre: c.nombre,
      apellido: c.apellido,
      cedula: c.cedula ?? '',
      telefono: c.telefono,
      email: c.email ?? '',
      fechaNacimiento: c.fechaNacimiento ?? '',
      observaciones: c.observaciones ?? ''
    });
    setModalOpen(true);
  }

  async function verDetalle(c: Cliente) {
    try {
      const d = await clientesApi.getById(c.id);
      setDetalle(d);
      setDetalleOpen(true);
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!form.nombre.trim() || !form.apellido.trim() || !form.cedula.trim() || !form.telefono.trim()) {
      notifyError('Complete nombre, apellido, cédula y teléfono');
      return;
    }
    setSaving(true);
    try {
      if (editando) {
        await clientesApi.update(editando.id, form);
        success('Cliente actualizado correctamente');
      } else {
        await clientesApi.create(form);
        success('Cliente registrado correctamente');
      }
      setModalOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function pedirCambioEstado(c: Cliente) {
    setConfirmId(c.id);
    setConfirmAccion(c.activo ? 'desactivar' : 'activar');
    setConfirmOpen(true);
  }

  async function confirmarCambioEstado() {
    if (!confirmId) return;
    try {
      await clientesApi.setActivo(confirmId, confirmAccion === 'activar');
      success(confirmAccion === 'activar' ? 'Cliente activado' : 'Cliente desactivado');
      setConfirmOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  const columns: Column<Cliente>[] = [
    {
      key: 'nombre',
      header: 'Cliente',
      render: (c) => (
        <div>
          <p className="font-medium text-gray-900">
            {c.nombre} {c.apellido}
          </p>
          <p className="text-xs text-gray-500">{c.email || c.telefono}</p>
        </div>
      )
    },
    { key: 'cedula', header: 'Cédula', render: (c) => <span className="text-gray-600">{c.cedula}</span> },
    { key: 'telefono', header: 'Teléfono', render: (c) => <span className="text-gray-600">{c.telefono}</span> },
    {
      key: 'createdAt',
      header: 'Registro',
      render: (c) => <span className="text-gray-600">{formatFecha(c.createdAt)}</span>
    },
    {
      key: 'turnos',
      header: 'Turnos',
      render: (c) => <span className="text-gray-600">{c._count?.turnos ?? 0}</span>
    },
    {
      key: 'activo',
      header: 'Estado',
      render: (c) => <Badge tone={c.activo ? 'green' : 'gray'}>{c.activo ? 'Activo' : 'Inactivo'}</Badge>
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (c) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); verDetalle(c); }}>
            Ver
          </Button>
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openEditar(c); }}>
            Editar
          </Button>
          {admin && (
            <Button
              variant="ghost"
              size="sm"
              className={c.activo ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'}
              onClick={(e) => { e.stopPropagation(); pedirCambioEstado(c); }}
            >
              {c.activo ? 'Desactivar' : 'Activar'}
            </Button>
          )}
        </div>
      )
    }
  ];

  return (
    <Layout title="Clientes">
      <Card
        title="Gestión de clientes"
        subtitle={`${clientes.length} clientes`}
        actions={
          <Button size="sm" onClick={openNuevo}>
            + Nuevo cliente
          </Button>
        }
      >
        <div className="mb-4 flex flex-wrap gap-3">
          <div className="min-w-[200px] flex-1">
            <Input placeholder="Buscar por nombre, apellido, cédula o teléfono..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={filtroActivo} onChange={(e) => setFiltroActivo(e.target.value)} className="w-40">
            <option value="">Todos</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </Select>
        </div>
        <DataTable columns={columns} rows={clientes} loading={loading} onRowClick={verDetalle} emptyMessage="No hay clientes registrados" />
      </Card>

      {/* Modal crear/editar */}
      <Modal open={modalOpen} title={editando ? 'Editar cliente' : 'Nuevo cliente'} onClose={() => setModalOpen(false)} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Nombre" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            <Input label="Apellido" required value={form.apellido} onChange={(e) => setForm({ ...form, apellido: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Cédula" required value={form.cedula} onChange={(e) => setForm({ ...form, cedula: e.target.value })} />
            <Input label="Teléfono" required value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Fecha de nacimiento" type="date" value={form.fechaNacimiento} onChange={(e) => setForm({ ...form, fechaNacimiento: e.target.value })} />
          </div>
          <Textarea label="Observaciones" rows={3} value={form.observaciones} onChange={(e) => setForm({ ...form, observaciones: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editando ? 'Guardar cambios' : 'Registrar cliente'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Ficha de detalle */}
      <Modal open={detalleOpen} title="Ficha del cliente" onClose={() => setDetalleOpen(false)} size="xl">
        {detalle && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="text-lg font-bold text-gray-900">
                  {detalle.nombre} {detalle.apellido}
                </h4>
                <p className="text-sm text-gray-500">
                  C.I. {detalle.cedula} · {detalle.telefono}
                  {detalle.email && ` · ${detalle.email}`}
                </p>
                <p className="mt-1 text-xs text-gray-400">Registrado el {formatFecha(detalle.createdAt)}</p>
              </div>
              <Badge tone={detalle.activo ? 'green' : 'gray'}>{detalle.activo ? 'Activo' : 'Inactivo'}</Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-gray-50 p-3 text-center">
                <p className="text-lg font-bold text-gray-900">{detalle.historialTurnos.length}</p>
                <p className="text-xs text-gray-500">Turnos registrados</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 text-center">
                <p className="text-lg font-bold text-gray-900">{detalle.serviciosRealizados}</p>
                <p className="text-xs text-gray-500">Servicios realizados</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 text-center">
                <p className="text-lg font-bold text-brand-700">{formatMoneda(detalle.totalGastado)}</p>
                <p className="text-xs text-gray-500">Total gastado</p>
              </div>
            </div>

            <div>
              <h5 className="mb-2 text-sm font-semibold text-gray-800">Historial de turnos</h5>
              {detalle.historialTurnos.length === 0 ? (
                <p className="text-sm text-gray-400">Sin turnos registrados</p>
              ) : (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-100">
                  <table className="min-w-full divide-y divide-gray-100 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Fecha</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Hora</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Servicio</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Barbero</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Precio</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {detalle.historialTurnos.map((t) => (
                        <tr key={t.id}>
                          <td className="px-3 py-2">{t.fecha}</td>
                          <td className="px-3 py-2">{t.horaInicio}</td>
                          <td className="px-3 py-2">{t.servicio}</td>
                          <td className="px-3 py-2">{t.barbero}</td>
                          <td className="px-3 py-2">{formatMoneda(t.precio)}</td>
                          <td className="px-3 py-2">
                            <Badge tone={t.estado === 'COMPLETADO' ? 'green' : t.estado === 'CANCELADO' ? 'red' : 'amber'}>
                              {t.estado}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title={confirmAccion === 'desactivar' ? 'Desactivar cliente' : 'Activar cliente'}
        message={
          confirmAccion === 'desactivar'
            ? 'El cliente quedará inactivo pero conservará su historial. ¿Desea continuar?'
            : 'El cliente volverá a estar activo. ¿Desea continuar?'
        }
        confirmLabel={confirmAccion === 'desactivar' ? 'Desactivar' : 'Activar'}
        danger={confirmAccion === 'desactivar'}
        onConfirm={confirmarCambioEstado}
        onCancel={() => setConfirmOpen(false)}
      />
    </Layout>
  );
}
