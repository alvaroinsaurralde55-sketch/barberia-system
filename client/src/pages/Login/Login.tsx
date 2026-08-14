import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getErrorMessage } from '../../api/client';
import { Input } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useNotification } from '../../components/ui/Notification';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { error: notifyError } = useNotification();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      notifyError('Ingrese su email y contraseña');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      notifyError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-900 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-brand-600 text-2xl font-bold text-white">
            B
          </div>
          <h1 className="text-2xl font-bold text-white">BarberStudio</h1>
          <p className="mt-1 text-sm text-gray-400">Sistema de gestión para barberías</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="text-base font-semibold text-gray-900">Iniciar sesión</h2>
          <Input
            label="Email"
            type="email"
            placeholder="admin@barberstudio.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
          <Input
            label="Contraseña"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <Button type="submit" className="w-full" size="lg" loading={loading}>
            Ingresar
          </Button>
        </form>
        <p className="mt-6 text-center text-xs text-gray-500">
          Credenciales demo — Admin: admin@barberstudio.com · Recepción: recepcion@barberstudio.com
        </p>
      </div>
    </div>
  );
}
