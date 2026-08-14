import { FormEvent, useCallback, useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import DataTable, { Column } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Input, Select } from '../../components/ui/Input';
import { usuariosApi } from '../../api/endpoints';
import { getErrorMessage } from '../../api/client';
import { useNotification } from '../../components/ui/Notification';
import { useAuth } from '../../contexts/AuthContext';
import type { Usuario } from '../../types';
import { formatFecha } from '../../utils/format';

const vacio = { nombre: '', email: '', password: '', rol: 'RECEPCION' };

export default function Usuarios() {
  const { user: sesion } = useAuth();
  const { success, error: notifyError } = useNotification();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Usuario | null>(null);
  const [form, setForm] = useState(vacio);
  const [saving, setSaving] = useState(false);

  const [pwModal, setPwModal] = useState(false);
  const [pwUsuario, setPwUsuario] = useState<Usuario | null>(null);
  const [pwForm, setPwForm] = useState({ passwordActual: '', nuevaPassword: '' });

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAccion, setConfirmAccion] = useState<'activar' | 'desactivar'>('desactivar');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsuarios(await usuariosApi.list());
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [notifyError]);

  useEffect(() => {
    load();
  }, [load]);

  function openNuevo() {
    setEditando(null);
    setForm(vacio);
    setModalOpen(true);
  }

  function openEditar(u: Usuario) {
    setEditando(u);
    setForm({ nombre: u.nombre, email: u.email, password: '', rol: u.rol });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!form.nombre.trim() || !form.email.trim()) {
      notifyError('Complete nombre y email');
      return;
    }
    if (!editando && form.password.length < 8) {
      notifyError('La contraseña debe tener al menos 8 caracteres');
      return;
    }
    setSaving(true);
    try {
      if (editando) {
        await usuariosApi.update(editando.id, { nombre: form.nombre, email: form.email, rol: form.rol as Usuario['rol'] });
        success('Usuario actualizado correctamente');
      } else {
        await usuariosApi.create(form);
        success('Usuario creado correctamente');
      }
      setModalOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function openPw(u: Usuario) {
    setPwUsuario(u);
    setPwForm({ passwordActual: '', nuevaPassword: '' });
    setPwModal(true);
  }

  async function handlePw(e: FormEvent) {
    e.preventDefault();
    if (!pwUsuario) return;
    if (pwForm.nuevaPassword.length < 8) {
      notifyError('La nueva contraseña debe tener al menos 8 caracteres');
      return;
    }
    try {
      await usuariosApi.cambiarPassword(pwUsuario.id, pwForm);
      success('Contraseña actualizada correctamente');
      setPwModal(false);
    } catch (err) {
      notifyError(getErrorMessage(err));
    }
  }

  function pedirCambioEstado(u: Usuario) {
    setConfirmId(u.id);
    setConfirmAccion(u.activo ? 'desactivar' : 'activar');
    setConfirmOpen(true);
  }

  async function confirmarCambioEstado() {
    if (!confirmId) return;
    try {
      await usuariosApi.setActivo(confirmId, confirmAccion === 'activar');
      success(confirmAccion === 'activar' ? 'Usuario activado' : 'Usuario desactivado');
      setConfirmOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  const columns: Column<Usuario>[] = [
    {
      key: 'nombre',
      header: 'Usuario',
      render: (u) => (
        <div>
          <p className="font-medium text-gray-900">{u.nombre}</p>
          <p className="text-xs text-gray-500">{u.email}</p>
        </div>
      )
    },
    {
      key: 'rol',
      header: 'Rol',
      render: (u) => <Badge tone={u.rol === 'ADMIN' ? 'brand' : 'blue'}>{u.rol === 'ADMIN' ? 'Administrador' : 'Recepción'}</Badge>
    },
    { key: 'createdAt', header: 'Creado', render: (u) => <span className="text-gray-600">{formatFecha(u.createdAt)}</span> },
    {
      key: 'activo',
      header: 'Estado',
      render: (u) => <Badge tone={u.activo ? 'green' : 'gray'}>{u.activo ? 'Activo' : 'Inactivo'}</Badge>
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (u) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openEditar(u); }}>
            Editar
          </Button>
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openPw(u); }}>
            Contraseña
          </Button>
          {u.id !== sesion?.id && (
            <Button
              variant="ghost"
              size="sm"
              className={u.activo ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'}
              onClick={(e) => { e.stopPropagation(); pedirCambioEstado(u); }}
            >
              {u.activo ? 'Desactivar' : 'Activar'}
            </Button>
          )}
        </div>
      )
    }
  ];

  return (
    <Layout title="Usuarios">
      <Card
        title="Gestión de usuarios"
        subtitle={`${usuarios.length} usuarios`}
        actions={
          <Button size="sm" onClick={openNuevo}>
            + Nuevo usuario
          </Button>
        }
      >
        <DataTable columns={columns} rows={usuarios} loading={loading} emptyMessage="No hay usuarios registrados" />
      </Card>

      <Modal open={modalOpen} title={editando ? 'Editar usuario' : 'Nuevo usuario'} onClose={() => setModalOpen(false)} size="md">
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Nombre" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {!editando && (
            <Input label="Contraseña" type="password" required placeholder="Mínimo 8 caracteres" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          )}
          <Select label="Rol" value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}>
            <option value="ADMIN">Administrador</option>
            <option value="RECEPCION">Recepción</option>
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editando ? 'Guardar cambios' : 'Crear usuario'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={pwModal} title={`Cambiar contraseña — ${pwUsuario?.nombre ?? ''}`} onClose={() => setPwModal(false)} size="sm">
        <form onSubmit={handlePw} className="space-y-4">
          <Input
            label="Contraseña actual"
            type="password"
            required
            value={pwForm.passwordActual}
            onChange={(e) => setPwForm({ ...pwForm, passwordActual: e.target.value })}
            placeholder="Solo si cambia su propia contraseña"
          />
          <Input
            label="Nueva contraseña"
            type="password"
            required
            value={pwForm.nuevaPassword}
            onChange={(e) => setPwForm({ ...pwForm, nuevaPassword: e.target.value })}
            placeholder="Mínimo 8 caracteres"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setPwModal(false)}>
              Cancelar
            </Button>
            <Button type="submit">Cambiar contraseña</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title={confirmAccion === 'desactivar' ? 'Desactivar usuario' : 'Activar usuario'}
        message={
          confirmAccion === 'desactivar'
            ? 'El usuario no podrá iniciar sesión. ¿Desea continuar?'
            : 'El usuario podrá iniciar sesión nuevamente. ¿Desea continuar?'
        }
        confirmLabel={confirmAccion === 'desactivar' ? 'Desactivar' : 'Activar'}
        danger={confirmAccion === 'desactivar'}
        onConfirm={confirmarCambioEstado}
        onCancel={() => setConfirmOpen(false)}
      />
    </Layout>
  );
}
