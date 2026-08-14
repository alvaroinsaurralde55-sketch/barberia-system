import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import DataTable, { Column } from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Input, Select } from '../../components/ui/Input';
import { ventasApi, clientesApi, serviciosApi, productosApi, turnosApi } from '../../api/endpoints';
import { getErrorMessage } from '../../api/client';
import { useNotification } from '../../components/ui/Notification';
import type { Cliente, Servicio, Producto, Turno, Venta } from '../../types';
import { formatFecha, formatMoneda, todayISO } from '../../utils/format';

interface ItemSeleccionado {
  key: string;
  tipo: 'servicio' | 'producto';
  id: string;
  nombre: string;
  precioUnitario: number;
  cantidad: number;
}

const formasPago = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'TARJETA', label: 'Tarjeta' },
  { value: 'OTRO', label: 'Otro' }
];

export default function Ventas() {
  const { success, error: notifyError } = useNotification();

  const [ventas, setVentas] = useState<Venta[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [turnosCompletados, setTurnosCompletados] = useState<Turno[]>([]);

  const [clienteId, setClienteId] = useState('');
  const [turnoId, setTurnoId] = useState('');
  const [formaPago, setFormaPago] = useState('EFECTIVO');
  const [descuento, setDescuento] = useState('0');
  const [items, setItems] = useState<ItemSeleccionado[]>([]);
  const [saving, setSaving] = useState(false);

  const [detalle, setDetalle] = useState<Venta | null>(null);
  const [detalleOpen, setDetalleOpen] = useState(false);
  const [confirmVenta, setConfirmVenta] = useState<Venta | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setVentas(await ventasApi.list());
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [notifyError]);

  useEffect(() => {
    load();
  }, [load]);

  async function openNuevo() {
    setModalOpen(true);
    setClienteId('');
    setTurnoId('');
    setFormaPago('EFECTIVO');
    setDescuento('0');
    setItems([]);
    try {
      const [c, s, p, t] = await Promise.all([
        clientesApi.list({ activo: 'true' }),
        serviciosApi.list({ activo: 'true' }),
        productosApi.list({ activo: 'true' }),
        turnosApi.list({ desde: todayISO(), estado: 'COMPLETADO' })
      ]);
      setClientes(c);
      setServicios(s);
      setProductos(p);
      setTurnosCompletados(t);
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  const subtotal = useMemo(() => items.reduce((acc, i) => acc + i.precioUnitario * i.cantidad, 0), [items]);
  const descuentoNum = Number(descuento) || 0;
  const total = Math.max(0, subtotal - descuentoNum);

  function agregarItem(tipo: 'servicio' | 'producto', id: string) {
    const source = tipo === 'servicio' ? servicios : productos;
    const item = source.find((x) => x.id === id);
    if (!item) return;
    setItems((prev) => {
      const existe = prev.find((i) => i.key === id);
      if (existe) {
        return prev.map((i) => (i.key === id ? { ...i, cantidad: i.cantidad + 1 } : i));
      }
      return [...prev, { key: id, tipo, id, nombre: item.nombre, precioUnitario: item.precio, cantidad: 1 }];
    });
  }

  function quitarItem(key: string) {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!clienteId) {
      notifyError('Seleccione un cliente');
      return;
    }
    if (items.length === 0) {
      notifyError('Agregue al menos un servicio o producto');
      return;
    }
    if (descuentoNum > subtotal) {
      notifyError('El descuento no puede ser mayor que el subtotal');
      return;
    }
    setSaving(true);
    try {
      await ventasApi.create({
        clienteId,
        turnoId: turnoId || null,
        barberoId: null,
        detalle: items.map((i) => ({
          ...(i.tipo === 'servicio' ? { servicioId: i.id } : { productoId: i.id }),
          cantidad: i.cantidad
        })),
        descuento: descuentoNum,
        formaPago
      });
      success('Venta registrada correctamente');
      setModalOpen(false);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function pedirAnular(v: Venta) {
    setConfirmVenta(v);
  }

  async function confirmarAnular() {
    if (!confirmVenta) return;
    try {
      await ventasApi.anular(confirmVenta.id);
      success('Venta anulada');
      setConfirmVenta(null);
      load();
    } catch (e) {
      notifyError(getErrorMessage(e));
    }
  }

  function verDetalle(v: Venta) {
    setDetalle(v);
    setDetalleOpen(true);
  }

  const columns: Column<Venta>[] = [
    {
      key: 'fecha',
      header: 'Fecha',
      render: (v) => <span className="text-gray-600">{formatFecha(v.createdAt)}</span>
    },
    { key: 'cliente', header: 'Cliente', render: (v) => <span className="font-medium text-gray-900">{v.cliente ?? '-'}</span> },
    {
      key: 'items',
      header: 'Ítems',
      render: (v) => (
        <div className="max-w-[200px]">
          <p className="truncate text-gray-600">{v.detalle.map((d) => d.concepto).join(', ')}</p>
          <p className="text-xs text-gray-400">{v.detalle.length} ítem(s)</p>
        </div>
      )
    },
    {
      key: 'formaPago',
      header: 'Pago',
      render: (v) => <Badge tone={v.formaPago === 'EFECTIVO' ? 'green' : v.formaPago === 'TRANSFERENCIA' ? 'blue' : v.formaPago === 'TARJETA' ? 'purple' : 'gray'}>{v.formaPago}</Badge>
    },
    { key: 'total', header: 'Total', render: (v) => <span className="font-semibold text-gray-900">{formatMoneda(v.total)}</span> },
    {
      key: 'estado',
      header: 'Estado',
      render: (v) => <Badge tone={v.estado === 'PAGADA' ? 'green' : v.estado === 'ANULADA' ? 'red' : 'amber'}>{v.estado}</Badge>
    },
    {
      key: 'acciones',
      header: 'Acciones',
      render: (v) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); verDetalle(v); }}>
            Ver
          </Button>
          {v.estado !== 'ANULADA' && (
            <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" onClick={(e) => { e.stopPropagation(); pedirAnular(v); }}>
              Anular
            </Button>
          )}
        </div>
      )
    }
  ];

  return (
    <Layout title="Ventas">
      <Card
        title="Registro de ventas"
        subtitle={`${ventas.length} ventas`}
        actions={
          <Button size="sm" onClick={openNuevo}>
            + Nueva venta
          </Button>
        }
      >
        <DataTable columns={columns} rows={ventas} loading={loading} onRowClick={verDetalle} emptyMessage="No hay ventas registradas" />
      </Card>

      {/* Modal nueva venta */}
      <Modal open={modalOpen} title="Registrar venta" onClose={() => setModalOpen(false)} size="xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select label="Cliente" required value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
              <option value="">Seleccionar cliente...</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} {c.apellido}
                </option>
              ))}
            </Select>
            <Select label="Turno (opcional)" value={turnoId} onChange={(e) => setTurnoId(e.target.value)}>
              <option value="">Sin turno</option>
              {turnosCompletados.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fecha} {t.horaInicio} · {t.cliente ?? '-'}
                </option>
              ))}
            </Select>
            <Select label="Forma de pago" value={formaPago} onChange={(e) => setFormaPago(e.target.value)}>
              {formasPago.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="rounded-lg border border-gray-200 p-4">
            <p className="mb-3 text-sm font-semibold text-gray-700">Agregar ítems</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select value="" onChange={(e) => { if (e.target.value) { agregarItem('servicio', e.target.value); e.target.value = ''; } }}>
                <option value="">+ Servicio...</option>
                {servicios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} — {formatMoneda(s.precio)}
                  </option>
                ))}
              </Select>
              <Select value="" onChange={(e) => { if (e.target.value) { agregarItem('producto', e.target.value); e.target.value = ''; } }}>
                <option value="">+ Producto...</option>
                {productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} — {formatMoneda(p.precio)}
                  </option>
                ))}
              </Select>
            </div>

            {items.length > 0 && (
              <div className="mt-3 divide-y divide-gray-100">
                {items.map((i) => (
                  <div key={i.key} className="flex items-center justify-between py-2 text-sm">
                    <div>
                      <p className="font-medium text-gray-800">{i.nombre}</p>
                      <p className="text-xs text-gray-500">
                        {formatMoneda(i.precioUnitario)} × {i.cantidad}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-gray-900">{formatMoneda(i.precioUnitario * i.cantidad)}</span>
                      <button type="button" onClick={() => quitarItem(i.key)} className="text-red-500 hover:text-red-700">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="w-40">
              <Input label="Descuento (Gs.)" type="number" min={0} value={descuento} onChange={(e) => setDescuento(e.target.value)} />
            </div>
            <div className="space-y-1 text-right">
              <p className="text-sm text-gray-500">
                Subtotal: <span className="font-medium text-gray-800">{formatMoneda(subtotal)}</span>
              </p>
              {descuentoNum > 0 && (
                <p className="text-sm text-gray-500">
                  Descuento: <span className="font-medium text-red-600">-{formatMoneda(descuentoNum)}</span>
                </p>
              )}
              <p className="text-lg font-bold text-gray-900">{formatMoneda(total)}</p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              Registrar venta
            </Button>
          </div>
        </form>
      </Modal>

      {/* Detalle de venta */}
      <Modal open={detalleOpen} title="Detalle de venta" onClose={() => setDetalleOpen(false)} size="md">
        {detalle && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="font-semibold text-gray-900">{detalle.cliente ?? 'Cliente'}</p>
                <p className="text-xs text-gray-500">{formatFecha(detalle.createdAt)}</p>
              </div>
              <Badge tone={detalle.estado === 'PAGADA' ? 'green' : 'red'}>{detalle.estado}</Badge>
            </div>
            <div className="divide-y divide-gray-100 rounded-lg border border-gray-100">
              {detalle.detalle.map((d) => (
                <div key={d.id} className="flex justify-between px-3 py-2 text-sm">
                  <span className="text-gray-700">
                    {d.concepto} <span className="text-gray-400">× {d.cantidad}</span>
                  </span>
                  <span className="font-medium text-gray-900">{formatMoneda(d.subtotal)}</span>
                </div>
              ))}
              <div className="flex justify-between px-3 py-2 text-sm text-gray-500">
                <span>Subtotal</span>
                <span>{formatMoneda(detalle.subtotal)}</span>
              </div>
              {detalle.descuento > 0 && (
                <div className="flex justify-between px-3 py-2 text-sm text-red-600">
                  <span>Descuento</span>
                  <span>-{formatMoneda(detalle.descuento)}</span>
                </div>
              )}
              <div className="flex justify-between bg-gray-50 px-3 py-2 text-sm font-bold text-gray-900">
                <span>Total</span>
                <span>{formatMoneda(detalle.total)}</span>
              </div>
            </div>
            <p className="text-sm text-gray-500">
              Pago: <span className="font-medium text-gray-700">{detalle.formaPago}</span>
              {detalle.turno && (
                <>
                  {' '}· Turno: <span className="font-medium text-gray-700">{detalle.turno.fecha} {detalle.turno.horaInicio}</span>
                </>
              )}
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmVenta}
        title="Anular venta"
        message="La venta quedará anulada y no se contará en los ingresos. ¿Desea continuar?"
        confirmLabel="Anular venta"
        danger
        onConfirm={confirmarAnular}
        onCancel={() => setConfirmVenta(null)}
      />
    </Layout>
  );
}
