import { FormEvent, useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { configuracionApi } from '../../api/endpoints';
import { getErrorMessage } from '../../api/client';
import { useNotification } from '../../components/ui/Notification';
import type { Configuracion } from '../../types';

const diasHorario = [
  { key: 'lunes', label: 'Lunes' },
  { key: 'martes', label: 'Martes' },
  { key: 'miercoles', label: 'Miércoles' },
  { key: 'jueves', label: 'Jueves' },
  { key: 'viernes', label: 'Viernes' },
  { key: 'sabado', label: 'Sábado' },
  { key: 'domingo', label: 'Domingo' }
];

export default function Configuracion() {
  const { success, error: notifyError } = useNotification();

  const [config, setConfig] = useState<Configuracion | null>(null);
  const [form, setForm] = useState({
    nombre: '',
    telefono: '',
    email: '',
    direccion: '',
    moneda: 'PYG',
    logoUrl: '',
    horarios: { lunes: '', martes: '', miercoles: '', jueves: '', viernes: '', sabado: '', domingo: '' } as Record<string, string>,
    datosContacto: '' as string
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    configuracionApi
      .get()
      .then((c) => {
        setConfig(c);
        setForm({
          nombre: c.nombre,
          telefono: c.telefono,
          email: c.email,
          direccion: c.direccion,
          moneda: c.moneda,
          logoUrl: c.logoUrl,
          horarios: {
            lunes: c.horarioAtencion?.lunes ?? '',
            martes: c.horarioAtencion?.martes ?? '',
            miercoles: c.horarioAtencion?.miercoles ?? '',
            jueves: c.horarioAtencion?.jueves ?? '',
            viernes: c.horarioAtencion?.viernes ?? '',
            sabado: c.horarioAtencion?.sabado ?? '',
            domingo: c.horarioAtencion?.domingo ?? ''
          },
          datosContacto: c.datosContacto ? Object.entries(c.datosContacto).map(([k, v]) => `${k}: ${v}`).join('\n') : ''
        });
      })
      .catch((e) => notifyError(getErrorMessage(e)));
  }, [notifyError]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const datosContacto: Record<string, string> = {};
      form.datosContacto.split('\n').forEach((linea) => {
        const [k, ...rest] = linea.split(':');
        if (k?.trim() && rest.length) {
          datosContacto[k.trim()] = rest.join(':').trim();
        }
      });
      await configuracionApi.update({
        nombre: form.nombre,
        telefono: form.telefono,
        email: form.email,
        direccion: form.direccion,
        moneda: form.moneda,
        logoUrl: form.logoUrl,
        horarioAtencion: form.horarios,
        datosContacto: Object.keys(datosContacto).length ? datosContacto : null
      });
      success('Configuración guardada correctamente');
    } catch (err) {
      notifyError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!config) {
    return (
      <Layout title="Configuración">
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Configuración">
      <Card title="Configuración de la barbería" subtitle="Datos generales del negocio">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Nombre de la barbería" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            <Input label="Teléfono" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Dirección" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
            <Input label="Logo (URL)" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} placeholder="https://..." />
            <Input label="Moneda" value={form.moneda} onChange={(e) => setForm({ ...form, moneda: e.target.value })} placeholder="PYG" />
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-gray-700">Horario de atención</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {diasHorario.map((d) => (
                <Input
                  key={d.key}
                  label={d.label}
                  value={form.horarios[d.key]}
                  onChange={(e) => setForm({ ...form, horarios: { ...form.horarios, [d.key]: e.target.value } })}
                  placeholder="09:00 - 19:00"
                />
              ))}
            </div>
          </div>

          <Textarea
            label="Datos de contacto adicionales (una por línea: clave: valor)"
            rows={3}
            value={form.datosContacto}
            onChange={(e) => setForm({ ...form, datosContacto: e.target.value })}
            placeholder={'instagram: @barberstudio\nwhatsapp: +595 981 555 123'}
          />

          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              Guardar configuración
            </Button>
          </div>
        </form>
      </Card>
    </Layout>
  );
}
