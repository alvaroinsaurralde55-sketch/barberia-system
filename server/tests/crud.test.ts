import request from 'supertest';
import app from '../src/app';

let adminToken = '';

beforeAll(async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'Admin123!' });
  adminToken = res.body.accessToken;
});

const auth = () => `Bearer ${adminToken}`;

describe('Clientes', () => {
  it('crea un cliente', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', auth())
      .send({ nombre: 'Ana', apellido: 'Gómez', cedula: '1112223', telefono: '0981 555 666', email: 'ana@test.com' });

    expect(res.status).toBe(201);
    expect(res.body.nombre).toBe('Ana');
    expect(res.body.cedula).toBe('1112223');
    expect(res.body.activo).toBe(true);
  });

  it('rechaza cliente sin cédula', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', auth())
      .send({ nombre: 'Ana', apellido: 'Gómez', cedula: '', telefono: '0981 555 666' });

    expect(res.status).toBe(400);
  });

  it('rechaza cliente sin nombre', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', auth())
      .send({ nombre: '', apellido: 'Gómez', cedula: '1112224', telefono: '0981 555 666' });

    expect(res.status).toBe(400);
  });

  it('rechaza email inválido', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', auth())
      .send({ nombre: 'Ana', apellido: 'Gómez', cedula: '1112225', telefono: '0981 555 666', email: 'no-es-email' });

    expect(res.status).toBe(400);
  });

  it('rechaza cliente con cédula duplicada en la misma barbería', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', auth())
      .send({ nombre: 'Ana', apellido: 'Gómez', cedula: '1112223', telefono: '0981 555 666' });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('cédula');
  });

  it('busca cliente por cédula', async () => {
    const res = await request(app).get('/api/clientes?q=1112223').set('Authorization', auth());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.some((c: { cedula: string }) => c.cedula === '1112223')).toBe(true);
  });

  it('lista clientes', async () => {
    const res = await request(app).get('/api/clientes').set('Authorization', auth());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('desactiva cliente sin eliminar historial', async () => {
    const creado = await request(app)
      .post('/api/clientes')
      .set('Authorization', auth())
      .send({ nombre: 'Luis', apellido: 'Ramos', cedula: '1112226', telefono: '0981 777 888' });
    const id = creado.body.id;

    const desactivado = await request(app).patch(`/api/clientes/${id}/estado`).set('Authorization', auth()).send({ activo: false });
    expect(desactivado.status).toBe(200);
    expect(desactivado.body.activo).toBe(false);
  });
});

describe('Servicios', () => {
  it('crea un servicio', async () => {
    const res = await request(app)
      .post('/api/servicios')
      .set('Authorization', auth())
      .send({ nombre: 'Barba premium', descripcion: 'Arreglo completo', precio: 25000, duracionMinutos: 25 });

    expect(res.status).toBe(201);
    expect(res.body.precio).toBe(25000);
  });

  it('rechaza precio negativo', async () => {
    const res = await request(app)
      .post('/api/servicios')
      .set('Authorization', auth())
      .send({ nombre: 'Mal servicio', precio: -100, duracionMinutos: 30 });

    expect(res.status).toBe(400);
  });

  it('rechaza duración menor a 5 minutos', async () => {
    const res = await request(app)
      .post('/api/servicios')
      .set('Authorization', auth())
      .send({ nombre: 'Servicio corto', precio: 10000, duracionMinutos: 2 });

    expect(res.status).toBe(400);
  });

  it('rechaza duplicado de nombre', async () => {
    const res = await request(app)
      .post('/api/servicios')
      .set('Authorization', auth())
      .send({ nombre: 'Corte clásico', precio: 30000, duracionMinutos: 30 });

    expect(res.status).toBe(409);
  });

  it('desactiva servicio', async () => {
    const creado = await request(app)
      .post('/api/servicios')
      .set('Authorization', auth())
      .send({ nombre: 'Temporal', precio: 10000, duracionMinutos: 15 });
    const id = creado.body.id;

    const res = await request(app).patch(`/api/servicios/${id}/estado`).set('Authorization', auth()).send({ activo: false });
    expect(res.status).toBe(200);
    expect(res.body.activo).toBe(false);
  });
});
