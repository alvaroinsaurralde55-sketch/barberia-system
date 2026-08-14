import request from 'supertest';
import app from '../src/app';

let adminToken = '';
let clienteId = '';
let barberoId = '';
let servicioId = '';
let productoId = '';

beforeAll(async () => {
  const login = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'Admin123!' });
  adminToken = login.body.accessToken;
  const auth = `Bearer ${adminToken}`;

  const [clientes, barberos, servicios, productos] = await Promise.all([
    request(app).get('/api/clientes').set('Authorization', auth),
    request(app).get('/api/barberos').set('Authorization', auth),
    request(app).get('/api/servicios').set('Authorization', auth),
    request(app).get('/api/productos').set('Authorization', auth)
  ]);
  clienteId = clientes.body[0].id;
  barberoId = barberos.body[0].id;
  servicioId = servicios.body[0].id;
  productoId = productos.body[0].id;
});

const auth = () => `Bearer ${adminToken}`;

describe('Ventas', () => {
  it('registra venta manual de servicio y calcula total', async () => {
    const res = await request(app)
      .post('/api/ventas')
      .set('Authorization', auth())
      .send({
        clienteId,
        detalle: [{ servicioId, cantidad: 2 }],
        formaPago: 'EFECTIVO'
      });

    expect(res.status).toBe(201);
    expect(res.body.subtotal).toBe(60000); // 2 × 30000
    expect(res.body.total).toBe(60000);
    expect(res.body.estado).toBe('PAGADA');
  });

  it('aplica descuento correctamente', async () => {
    const res = await request(app)
      .post('/api/ventas')
      .set('Authorization', auth())
      .send({
        clienteId,
        detalle: [{ servicioId, cantidad: 1 }],
        descuento: 5000,
        formaPago: 'TARJETA'
      });

    expect(res.status).toBe(201);
    expect(res.body.subtotal).toBe(30000);
    expect(res.body.descuento).toBe(5000);
    expect(res.body.total).toBe(25000);
  });

  it('rechaza descuento mayor que subtotal', async () => {
    const res = await request(app)
      .post('/api/ventas')
      .set('Authorization', auth())
      .send({
        clienteId,
        detalle: [{ servicioId, cantidad: 1 }],
        descuento: 50000,
        formaPago: 'EFECTIVO'
      });

    expect(res.status).toBe(409);
  });

  it('vende producto y descuenta stock', async () => {
    const res = await request(app)
      .post('/api/ventas')
      .set('Authorization', auth())
      .send({
        clienteId,
        detalle: [{ productoId, cantidad: 2 }],
        formaPago: 'EFECTIVO'
      });

    expect(res.status).toBe(201);
    expect(res.body.total).toBe(90000); // 2 × 45000

    // Verificar que el stock bajó de 10 a 8
    const productos = await request(app).get('/api/productos').set('Authorization', auth());
    const prod = productos.body.find((p: { id: string }) => p.id === productoId);
    expect(prod.stock).toBe(8);
  });

  it('rechaza venta sin ítems', async () => {
    const res = await request(app)
      .post('/api/ventas')
      .set('Authorization', auth())
      .send({ clienteId, detalle: [], formaPago: 'EFECTIVO' });

    expect(res.status).toBe(400);
  });

  it('rechaza venta con stock insuficiente', async () => {
    const res = await request(app)
      .post('/api/ventas')
      .set('Authorization', auth())
      .send({
        clienteId,
        detalle: [{ productoId, cantidad: 999 }],
        formaPago: 'EFECTIVO'
      });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('Stock insuficiente');
  });

  it('registra pago de turno completado', async () => {
    // Crear y completar un turno
    const turno = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: '2030-02-13', horaInicio: '14:00' });
    expect(turno.status).toBe(201);
    await request(app)
      .patch(`/api/turnos/${turno.body.id}/estado`)
      .set('Authorization', auth())
      .send({ estado: 'COMPLETADO' });

    const res = await request(app)
      .post('/api/ventas')
      .set('Authorization', auth())
      .send({
        clienteId,
        barberoId,
        turnoId: turno.body.id,
        detalle: [{ servicioId, cantidad: 1 }],
        formaPago: 'TRANSFERENCIA'
      });

    expect(res.status).toBe(201);
    expect(res.body.turnoId).toBe(turno.body.id);
    expect(res.body.total).toBe(30000);
  });

  it('rechaza pago duplicado para el mismo turno', async () => {
    const turno = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: '2030-02-11', horaInicio: '15:00' });
    await request(app)
      .patch(`/api/turnos/${turno.body.id}/estado`)
      .set('Authorization', auth())
      .send({ estado: 'COMPLETADO' });

    const payload = {
      clienteId,
      barberoId,
      turnoId: turno.body.id,
      detalle: [{ servicioId, cantidad: 1 }],
      formaPago: 'EFECTIVO'
    };

    const primero = await request(app).post('/api/ventas').set('Authorization', auth()).send(payload);
    expect(primero.status).toBe(201);

    const duplicado = await request(app).post('/api/ventas').set('Authorization', auth()).send(payload);
    expect(duplicado.status).toBe(409);
    expect(duplicado.body.message).toContain('ya tiene un pago');
  });

  it('rechaza pago para turno no completado', async () => {
    const turno = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: '2030-02-12', horaInicio: '16:00' });

    const res = await request(app)
      .post('/api/ventas')
      .set('Authorization', auth())
      .send({
        clienteId,
        turnoId: turno.body.id,
        detalle: [{ servicioId, cantidad: 1 }],
        formaPago: 'EFECTIVO'
      });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('turnos completados');
  });
});
