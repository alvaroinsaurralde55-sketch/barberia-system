import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function setup() {
  // Base de datos de pruebas: usar la BD barbersystem_test
  process.env.DATABASE_URL = process.env.DATABASE_URL_TEST ?? 'postgresql://postgres:postgres@localhost:5432/barbersystem_test?schema=public';
  process.env.NODE_ENV = 'test';
  process.env.JWT_ACCESS_SECRET = 'test-access-secret';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';

  // Limpiar datos previos de pruebas
  await prisma.detalleVenta.deleteMany();
  await prisma.venta.deleteMany();
  await prisma.turno.deleteMany();
  await prisma.producto.deleteMany();
  await prisma.servicio.deleteMany();
  await prisma.barbero.deleteMany();
  await prisma.cliente.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.configuracion.deleteMany();
  await prisma.barberia.deleteMany();

  // Datos base para las pruebas
  const barberia = await prisma.barberia.create({
    data: { nombre: 'Barber Test', moneda: 'PYG' }
  });

  const [admin, recepcion] = await Promise.all([
    prisma.usuario.create({
      data: {
        barberiaId: barberia.id,
        nombre: 'Admin Test',
        email: 'admin@test.com',
        passwordHash: await bcrypt.hash('Admin123!', 10),
        rol: 'ADMIN'
      }
    }),
    prisma.usuario.create({
      data: {
        barberiaId: barberia.id,
        nombre: 'Recepcion Test',
        email: 'recepcion@test.com',
        passwordHash: await bcrypt.hash('Recepcion123!', 10),
        rol: 'RECEPCION'
      }
    })
  ]);

  const cliente = await prisma.cliente.create({
    data: {
      barberiaId: barberia.id,
      nombre: 'Juan',
      apellido: 'Pérez',
      cedula: '1234567',
      telefono: '0981 123 456',
      email: 'juan@test.com'
    }
  });

  const barbero = await prisma.barbero.create({
    data: {
      barberiaId: barberia.id,
      nombre: 'Carlos',
      apellido: 'López',
      telefono: '0981 111 222',
      especialidad: 'Cortes',
      horarioTrabajo: {
        lunes: true,
        martes: true,
        miercoles: true,
        jueves: true,
        viernes: true,
        sabado: true,
        domingo: false,
        horaInicio: '09:00',
        horaFin: '19:00'
      }
    }
  });

  const servicio = await prisma.servicio.create({
    data: {
      barberiaId: barberia.id,
      nombre: 'Corte clásico',
      descripcion: 'Corte tradicional',
      precio: 30000,
      duracionMinutos: 30
    }
  });

  const producto = await prisma.producto.create({
    data: {
      barberiaId: barberia.id,
      nombre: 'Pomada',
      precio: 45000,
      stock: 10,
      stockMinimo: 3
    }
  });

  return {
    barberia,
    admin,
    recepcion,
    cliente,
    barbero,
    servicio,
    producto
  };
}

export async function teardown() {
  await prisma.$disconnect();
}
