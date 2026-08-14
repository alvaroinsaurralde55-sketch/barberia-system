import request from 'supertest';
import app from '../src/app';

describe('Autenticación', () => {
  it('login correcto devuelve token y usuario admin', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'Admin123!' });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.email).toBe('admin@test.com');
    expect(res.body.user.rol).toBe('ADMIN');
  });

  it('login correcto devuelve usuario recepción', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'recepcion@test.com', password: 'Recepcion123!' });

    expect(res.status).toBe(200);
    expect(res.body.user.rol).toBe('RECEPCION');
  });

  it('login con contraseña incorrecta falla', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'incorrecta' });

    expect(res.status).toBe(401);
    expect(res.body.message).toContain('Credenciales incorrectas');
  });

  it('login con email inexistente falla', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'noexiste@test.com', password: 'Admin123!' });

    expect(res.status).toBe(401);
  });

  it('acceso a endpoint protegido sin token falla', async () => {
    const res = await request(app).get('/api/clientes');

    expect(res.status).toBe(401);
  });
});
