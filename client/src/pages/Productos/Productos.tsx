import { FormEvent, useCallback, useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import DataTable, { Column } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Input, Textarea } from '../../components/ui/Input';
import { productosApi } from '../../api/endpoints';
import { getErrorMessage } from '../../api/client';
import { useNotification } from '../../components/ui/Notification';
import { useAuth, isAdmin } from '../../contexts/AuthContext';
import type { Producto } from '../../types';
import { formatMoneda } from '../../utils/format';

const vacio = { nombre: '', descripcion: '', precio: '', stock: '0', stockMinimo: '0' };

export default function Productos() {
  const { user } = useAuth();
  const admin = isAdmin(user);
  const { success, error: notifyError } = useNotification();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [soloStockBajo, setSoloStockBajo] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Producto | null>(null);
  const [form, setForm] = useState(vacio);
  const [saving, setSaving] = useState(false);

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAccion, setConfirmAccion] = useState<'activar' | 'desactivar'>('desactivar');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setProductos(
        await productosApi.list({
          q: q || undefined,
          stockBajo: soloStockBajo ? 'true' : undefined
        })
      );
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [q, soloStockBajo, notifyError]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  function openNuevo() {
    setEditando(null);
    setForm(vacio);
    setModalOpen(true);
  }

  function openEditar(p: Producto) {
    setEditando(p);
    setForm({
      nombre: p.nombre,
      descripcion: p.descripcion ?? '',
      precio: String(p.precio),
      stock: String(p.stock),
      stockMinimo: String(p.stockMinimo)
    });
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!form.nombre.trim()) {
      notifyError('El nombre del producto es obligatorio');
      return;
    }
    const precio = Number(form.precio);
    const stock = Number(form.stock);
    const stockMinimo = Number(form.stockMinimo);
    if (Number.isNaN(precio) || precio < 0) {
      notifyError('Ingrese un precio válido');
      return;
    }
    if (Number.isNaN(stock) || stock < 0 || Number.isNaN(stockMinimo) || stockMinimo < 0) {
      notifyError('El stock no puede ser negativo');
      return;
    }
    setSaving(true);
    try {
      const payload = { nombre: form.nombre, descripcion: form.descripcion, precio, stock, stockMinimo };
      if (editando) {
        await productosApi.update(editando.id, payload);
        success('Producto actualizado correctamente');
      } else {
        await productosApi.create(payload);
        success('Producto creado correctamente');
      }
      setModalOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function pedirCambioEstado(p: Producto) {
    setConfirmId(p.id);
    setConfirmAccion(p.activo ? 'desactivar' : 'activar');
    setConfirmOpen(true);
  }

  async function confirmarCambioEstado() {
    if (!confirmId) return;
    try {
      await productosApi.setActivo(confirmId, confirmAccion === 'activar');
      success(confirmAccion === 'activar' ? 'Producto activado' : 'Producto desactivado');
      setConfirmOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  const columns: Column<Producto>[] = [
    {
      key: 'nombre',
      header: 'Producto',
      render: (p) => (
        <div>
          <p className="font-medium text-gray-900">{p.nombre}</p>
          {p.descripcion && <p className="max-w-xs truncate text-xs text-gray-500">{p.descripcion}</p>}
        </div>
      )
    },
    { key: 'precio', header: 'Precio', render: (p) => <span className="font-medium text-gray-900">{formatMoneda(p.precio)}</span> },
    {
      key: 'stock',
      header: 'Stock',
      render: (p) => (
        <div className="flex items-center gap-2">
          <span className={p.stockBajo ? 'font-semibold text-red-600' : 'text-gray-700'}>{p.stock}</span>
          {p.stockBajo && <Badge tone="red">Bajo</Badge>}
        </div>
      )
    },
    { key: 'stockMinimo', header: 'Stock mín.', render: (p) => <span className="text-gray-600">{p.stockMinimo}</span> },
    {
      key: 'activo',
      header: 'Estado',
      render: (p) => <Badge tone={p.activo ? 'green' : 'gray'}>{p.activo ? 'Activo' : 'Inactivo'}</Badge>
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (p) =>
        admin ? (
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openEditar(p); }}>
              Editar
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={p.activo ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'}
              onClick={(e) => { e.stopPropagation(); pedirCambioEstado(p); }}
            >
              {p.activo ? 'Desactivar' : 'Activar'}
            </Button>
          </div>
        ) : null
    }
  ];

  const stockBajos = productos.filter((p) => p.stockBajo).length;

  return (
    <Layout title="Productos">
      {stockBajos > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <strong>{stockBajos} producto(s)</strong> con stock por debajo del mínimo. Considere reponer.
        </div>
      )}
      <Card
        title="Gestión de productos"
        subtitle={`${productos.length} productos`}
        actions={
          admin ? (
            <Button size="sm" onClick={openNuevo}>
              + Nuevo producto
            </Button>
          ) : undefined
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="min-w-[200px] flex-1">
            <Input placeholder="Buscar producto..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={soloStockBajo}
              onChange={(e) => setSoloStockBajo(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            Solo stock bajo
          </label>
        </div>
        <DataTable columns={columns} rows={productos} loading={loading} emptyMessage="No hay productos registrados" />
      </Card>

      <Modal open={modalOpen} title={editando ? 'Editar producto' : 'Nuevo producto'} onClose={() => setModalOpen(false)} size="md">
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Nombre" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          <Textarea label="Descripción" rows={3} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input label="Precio (Gs.)" type="number" min={0} required value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} />
            <Input label="Stock" type="number" min={0} required value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            <Input label="Stock mínimo" type="number" min={0} required value={form.stockMinimo} onChange={(e) => setForm({ ...form, stockMinimo: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editando ? 'Guardar cambios' : 'Crear producto'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title={confirmAccion === 'desactivar' ? 'Desactivar producto' : 'Activar producto'}
        message={
          confirmAccion === 'desactivar'
            ? 'El producto no podrá venderse. ¿Continuar?'
            : 'El producto volverá a estar disponible. ¿Continuar?'
        }
        confirmLabel={confirmAccion === 'desactivar' ? 'Desactivar' : 'Activar'}
        danger={confirmAccion === 'desactivar'}
        onConfirm={confirmarCambioEstado}
        onCancel={() => setConfirmOpen(false)}
      />
    </Layout>
  );
}
