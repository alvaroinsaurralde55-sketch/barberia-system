import request from 'supertest';
import app from '../src/app';

let adminToken = '';
let recepcionToken = '';

beforeAll(async () => {
  const adminRes = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'Admin123!' });
  adminToken = adminRes.body.accessToken;
  const recRes = await request(app).post('/api/auth/login').send({ email: 'recepcion@test.com', password: 'Recepcion123!' });
  recepcionToken = recRes.body.accessToken;
});

describe('Permisos por rol', () => {
  it('admin puede listar usuarios', async () => {
    const res = await request(app).get('/api/usuarios').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('recepción NO puede listar usuarios (403)', async () => {
    const res = await request(app).get('/api/usuarios').set('Authorization', `Bearer ${recepcionToken}`);
    expect(res.status).toBe(403);
  });

  it('recepción NO puede crear usuarios (403)', async () => {
    const res = await request(app)
      .post('/api/usuarios')
      .set('Authorization', `Bearer ${recepcionToken}`)
      .send({ nombre: 'X', email: 'x@x.com', password: '12345678', rol: 'RECEPCION' });
    expect(res.status).toBe(403);
  });

  it('recepción NO puede ver reportes (403)', async () => {
    const res = await request(app).get('/api/reportes/ventas').set('Authorization', `Bearer ${recepcionToken}`);
    expect(res.status).toBe(403);
  });

  it('admin puede ver reportes', async () => {
    const res = await request(app).get('/api/reportes/ventas').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('totalVendido');
  });

  it('recepción NO puede crear barberos (403)', async () => {
    const res = await request(app)
      .post('/api/barberos')
      .set('Authorization', `Bearer ${recepcionToken}`)
      .send({ nombre: 'A', apellido: 'B', telefono: '0981 000 000' });
    expect(res.status).toBe(403);
  });

  it('recepción SÍ puede ver barberos', async () => {
    const res = await request(app).get('/api/barberos').set('Authorization', `Bearer ${recepcionToken}`);
    expect(res.status).toBe(200);
  });

  it('recepción SÍ puede crear clientes', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', `Bearer ${recepcionToken}`)
      .send({ nombre: 'Cliente', apellido: 'Recepción', cedula: '2223334', telefono: '0982 999 888' });
    expect(res.status).toBe(201);
  });
});
