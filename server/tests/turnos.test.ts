import request from 'supertest';
import app from '../src/app';

let adminToken = '';
let clienteId = '';
let barberoId = '';
let servicioId = '';

beforeAll(async () => {
  const login = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'Admin123!' });
  adminToken = login.body.accessToken;
  const auth = `Bearer ${adminToken}`;

  const [clientes, barberos, servicios] = await Promise.all([
    request(app).get('/api/clientes').set('Authorization', auth),
    request(app).get('/api/barberos').set('Authorization', auth),
    request(app).get('/api/servicios').set('Authorization', auth)
  ]);
  clienteId = clientes.body[0].id;
  barberoId = barberos.body[0].id;
  servicioId = servicios.body[0].id;
});

const auth = () => `Bearer ${adminToken}`;
const FECHA = '2030-01-15';

describe('Turnos y disponibilidad', () => {
  it('crea un turno válido', async () => {
    const res = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: FECHA, horaInicio: '09:00' });

    expect(res.status).toBe(201);
    expect(res.body.estado).toBe('PENDIENTE');
    expect(res.body.horaFin).toBe('09:30');
  });

  it('rechaza turno solapado para el mismo barbero', async () => {
    const res = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: FECHA, horaInicio: '09:15' });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('ya tiene un turno');
  });

  it('permite turno contiguo sin solapamiento (09:30)', async () => {
    const res = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: FECHA, horaInicio: '09:30' });

    expect(res.status).toBe(201);
  });

  it('rechaza turno para barbero desactivado', async () => {
    // Desactivar el barbero
    await request(app).patch(`/api/barberos/${barberoId}/estado`).set('Authorization', auth()).send({ activo: false });

    const res = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: FECHA, horaInicio: '10:00' });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('desactivado');

    // Reactivar
    await request(app).patch(`/api/barberos/${barberoId}/estado`).set('Authorization', auth()).send({ activo: true });
  });

  it('rechaza turno con servicio desactivado', async () => {
    await request(app).patch(`/api/servicios/${servicioId}/estado`).set('Authorization', auth()).send({ activo: false });

    const res = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: FECHA, horaInicio: '11:00' });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('desactivado');

    await request(app).patch(`/api/servicios/${servicioId}/estado`).set('Authorization', auth()).send({ activo: true });
  });

  it('rechaza turno fuera del horario laboral', async () => {
    const res = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: FECHA, horaInicio: '07:00' });

    expect(res.status).toBe(409);
  });

  it('rechaza turno con cliente inexistente', async () => {
    const res = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId: '00000000-0000-0000-0000-000000000000', barberoId, servicioId, fecha: FECHA, horaInicio: '14:00' });

    expect(res.status).toBe(404);
  });

  it('rechaza turno en domingo (barbero no trabaja domingos)', async () => {
    const domingo = '2030-01-20'; // domingo
    const res = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: domingo, horaInicio: '10:00' });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('no trabaja');
  });

  it('permite reprogramar turno sin solapamiento', async () => {
    const turno = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: FECHA, horaInicio: '13:00' });

    const res = await request(app)
      .put(`/api/turnos/${turno.body.id}`)
      .set('Authorization', auth())
      .send({ fecha: FECHA, horaInicio: '14:00' });

    expect(res.status).toBe(200);
    expect(res.body.horaInicio).toBe('14:00');
  });

  it('cambia estado a completado', async () => {
    const turno = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: FECHA, horaInicio: '15:00' });

    const res = await request(app)
      .patch(`/api/turnos/${turno.body.id}/estado`)
      .set('Authorization', auth())
      .send({ estado: 'COMPLETADO' });

    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('COMPLETADO');
  });

  it('cancela un turno', async () => {
    const turno = await request(app)
      .post('/api/turnos')
      .set('Authorization', auth())
      .send({ clienteId, barberoId, servicioId, fecha: FECHA, horaInicio: '16:00' });

    const res = await request(app).post(`/api/turnos/${turno.body.id}/cancelar`).set('Authorization', auth());
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('CANCELADO');
  });
});
