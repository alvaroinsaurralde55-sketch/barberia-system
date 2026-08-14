import { PrismaClient, EstadoTurno, FormaPago } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function hoyISO(offsetDias = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDias);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function fechaISO(offsetDias: number, hora: string): Date {
  return new Date(`${hoyISO(offsetDias)}T${hora}`);
}

async function main() {
  console.log('🌱 Sembrando base de datos...');

  // Limpiar en orden (por FKs)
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

  // ===== Barbería =====
  const barberia = await prisma.barberia.create({
    data: {
      nombre: 'Barber Studio',
      telefono: '+595 21 555 1234',
      email: 'contacto@barberstudio.com.py',
      direccion: 'Av. Mariscal López 1420, Asunción',
      moneda: 'PYG'
    }
  });

  await prisma.configuracion.create({
    data: {
      barberiaId: barberia.id,
      horarioAtencion: {
        lunes: '09:00 - 19:00',
        martes: '09:00 - 19:00',
        miercoles: '09:00 - 19:00',
        jueves: '09:00 - 19:00',
        viernes: '09:00 - 20:00',
        sabado: '09:00 - 13:00',
        domingo: 'Cerrado'
      },
      datosContacto: {
        instagram: '@barberstudio.py',
        whatsapp: '+595 981 555 123'
      }
    }
  });

  // ===== Usuarios =====
  const hashAdmin = await bcrypt.hash('Admin123!', 10);
  const hashRecepcion = await bcrypt.hash('Recepcion123!', 10);

  await prisma.usuario.createMany({
    data: [
      {
        barberiaId: barberia.id,
        nombre: 'Administrador',
        email: 'admin@barberstudio.com',
        passwordHash: hashAdmin,
        rol: 'ADMIN'
      },
      {
        barberiaId: barberia.id,
        nombre: 'Recepción',
        email: 'recepcion@barberstudio.com',
        passwordHash: hashRecepcion,
        rol: 'RECEPCION'
      }
    ]
  });

  // ===== Clientes =====
  const clientes = await prisma.cliente.createMany({
    data: [
      { barberiaId: barberia.id, nombre: 'Carlos', apellido: 'Benítez', cedula: '1234567', telefono: '0981 123 456', email: 'carlos.benitez@gmail.com', fechaNacimiento: new Date('1990-03-14'), observaciones: 'Prefiere corte clásico' },
      { barberiaId: barberia.id, nombre: 'Miguel', apellido: 'González', cedula: '2345678', telefono: '0971 555 234', email: 'miguel.gonzalez@gmail.com', fechaNacimiento: new Date('1988-07-22') },
      { barberiaId: barberia.id, nombre: 'Jorge', apellido: 'Villalba', cedula: '3456789', telefono: '0985 777 890', email: 'jorge.villalba@hotmail.com', fechaNacimiento: new Date('1995-11-02') },
      { barberiaId: barberia.id, nombre: 'Andrés', apellido: 'Cáceres', cedula: '4567890', telefono: '0961 444 112', email: 'andres.caceres@gmail.com', fechaNacimiento: new Date('1982-01-30') },
      { barberiaId: barberia.id, nombre: 'Rodrigo', apellido: 'Mendoza', cedula: '5678901', telefono: '0982 333 445', email: '', fechaNacimiento: new Date('1998-06-17'), observaciones: 'Cliente nuevo' },
      { barberiaId: barberia.id, nombre: 'Federico', apellido: 'Rojas', cedula: '6789012', telefono: '0972 666 778', email: 'fede.rojas@gmail.com', fechaNacimiento: new Date('1993-09-09') },
      { barberiaId: barberia.id, nombre: 'Santiago', apellido: 'Duarte', cedula: '7890123', telefono: '0983 222 991', email: 'santi.duarte@gmail.com', fechaNacimiento: new Date('2000-12-25') }
    ]
  });

  const listaClientes = await prisma.cliente.findMany({ where: { barberiaId: barberia.id } });
  const [c1, c2, c3, c4, c5, c6, c7] = listaClientes;

  // ===== Barberos =====
  const barberos = await prisma.barbero.createMany({
    data: [
      {
        barberiaId: barberia.id,
        nombre: 'Luis', apellido: 'Martínez', telefono: '0981 111 222', email: 'luis.martinez@barberstudio.com',
        especialidad: 'Cortes clásicos y degradados', activo: true, fechaIncorporacion: new Date('2021-05-10'),
        horarioTrabajo: { lunes: true, martes: true, miercoles: true, jueves: true, viernes: true, sabado: true, domingo: false, horaInicio: '09:00', horaFin: '19:00' }
      },
      {
        barberiaId: barberia.id,
        nombre: 'Pedro', apellido: 'Acosta', telefono: '0971 333 444', email: 'pedro.acosta@barberstudio.com',
        especialidad: 'Barba y perfilado', activo: true, fechaIncorporacion: new Date('2022-02-15'),
        horarioTrabajo: { lunes: true, martes: true, miercoles: true, jueves: true, viernes: true, sabado: true, domingo: false, horaInicio: '10:00', horaFin: '20:00' }
      },
      {
        barberiaId: barberia.id,
        nombre: 'Mario', apellido: 'Torres', telefono: '0985 555 666', email: 'mario.torres@barberstudio.com',
        especialidad: 'Cortes infantiles', activo: true, fechaIncorporacion: new Date('2023-01-20'),
        horarioTrabajo: { lunes: true, martes: true, miercoles: true, jueves: true, viernes: false, sabado: true, domingo: false, horaInicio: '09:00', horaFin: '18:00' }
      },
      {
        barberiaId: barberia.id,
        nombre: 'Diego', apellido: 'Ramírez', telefono: '0962 777 888', email: 'diego.ramirez@barberstudio.com',
        especialidad: 'Corte premium y estilos modernos', activo: true, fechaIncorporacion: new Date('2024-08-01'),
        horarioTrabajo: { lunes: true, martes: true, miercoles: true, jueves: true, viernes: true, sabado: false, domingo: false, horaInicio: '11:00', horaFin: '21:00' }
      }
    ]
  });

  const listaBarberos = await prisma.barbero.findMany({ where: { barberiaId: barberia.id } });
  const [b1, b2, b3, b4] = listaBarberos;

  // ===== Servicios =====
  const servicios = await prisma.servicio.createMany({
    data: [
      { barberiaId: barberia.id, nombre: 'Corte clásico', descripcion: 'Corte tradicional con tijera y máquina', precio: 30000, duracionMinutos: 30, activo: true },
      { barberiaId: barberia.id, nombre: 'Corte + barba', descripcion: 'Corte de cabello y arreglo de barba completo', precio: 50000, duracionMinutos: 50, activo: true },
      { barberiaId: barberia.id, nombre: 'Barba', descripcion: 'Perfilado y arreglo de barba', precio: 20000, duracionMinutos: 20, activo: true },
      { barberiaId: barberia.id, nombre: 'Corte infantil', descripcion: 'Corte para niños hasta 12 años', precio: 25000, duracionMinutos: 25, activo: true },
      { barberiaId: barberia.id, nombre: 'Perfilado', descripcion: 'Perfilado de cejas y patillas', precio: 15000, duracionMinutos: 15, activo: true },
      { barberiaId: barberia.id, nombre: 'Corte premium', descripcion: 'Corte con lavado, styling y acabados premium', precio: 60000, duracionMinutos: 60, activo: true }
    ]
  });

  const listaServicios = await prisma.servicio.findMany({ where: { barberiaId: barberia.id } });
  const [s1, s2, s3, s4, s5, s6] = listaServicios;

  // ===== Productos =====
  const productos = await prisma.producto.createMany({
    data: [
      { barberiaId: barberia.id, nombre: 'Pomada clásica', descripcion: 'Pomada de fijación fuerte 100ml', precio: 45000, stock: 15, stockMinimo: 5, activo: true },
      { barberiaId: barberia.id, nombre: 'Cera modeladora', descripcion: 'Cera de acabado mate 80ml', precio: 40000, stock: 3, stockMinimo: 5, activo: true },
      { barberiaId: barberia.id, nombre: 'Aceite para barba', descripcion: 'Aceite nutritivo con aroma a sándalo 50ml', precio: 55000, stock: 10, stockMinimo: 4, activo: true },
      { barberiaId: barberia.id, nombre: 'Shampoo de barbería', descripcion: 'Shampoo profesional 250ml', precio: 35000, stock: 12, stockMinimo: 6, activo: true },
      { barberiaId: barberia.id, nombre: 'Crema para peinar', descripcion: 'Crema ligera para peinado diario 150ml', precio: 30000, stock: 2, stockMinimo: 4, activo: true }
    ]
  });

  const listaProductos = await prisma.producto.findMany({ where: { barberiaId: barberia.id } });
  const [p1, p2, p3, p4, p5] = listaProductos;

  // ===== Turnos =====
  const turnosData = [
    // Hoy
    { cliente: c1, barbero: b1, servicio: s1, offset: 0, hora: '09:00', estado: 'COMPLETADO' as EstadoTurno },
    { cliente: c2, barbero: b2, servicio: s3, offset: 0, hora: '10:00', estado: 'COMPLETADO' as EstadoTurno },
    { cliente: c3, barbero: b1, servicio: s2, offset: 0, hora: '11:00', estado: 'EN_ATENCION' as EstadoTurno },
    { cliente: c4, barbero: b3, servicio: s4, offset: 0, hora: '11:30', estado: 'CONFIRMADO' as EstadoTurno },
    { cliente: c5, barbero: b2, servicio: s1, offset: 0, hora: '13:00', estado: 'CONFIRMADO' as EstadoTurno },
    { cliente: c6, barbero: b1, servicio: s6, offset: 0, hora: '15:00', estado: 'PENDIENTE' as EstadoTurno },
    { cliente: c7, barbero: b4, servicio: s5, offset: 0, hora: '16:30', estado: 'PENDIENTE' as EstadoTurno },
    // Mañana
    { cliente: c2, barbero: b1, servicio: s1, offset: 1, hora: '09:30', estado: 'CONFIRMADO' as EstadoTurno },
    { cliente: c1, barbero: b2, servicio: s2, offset: 1, hora: '10:30', estado: 'PENDIENTE' as EstadoTurno },
    { cliente: c5, barbero: b3, servicio: s4, offset: 1, hora: '11:00', estado: 'PENDIENTE' as EstadoTurno },
    // Pasado mañana
    { cliente: c3, barbero: b1, servicio: s1, offset: 2, hora: '10:00', estado: 'PENDIENTE' as EstadoTurno },
    { cliente: c4, barbero: b4, servicio: s6, offset: 2, hora: '14:00', estado: 'PENDIENTE' as EstadoTurno },
    // Hace 3 días (histórico completado)
    { cliente: c1, barbero: b1, servicio: s2, offset: -3, hora: '10:00', estado: 'COMPLETADO' as EstadoTurno },
    { cliente: c2, barbero: b2, servicio: s1, offset: -3, hora: '11:00', estado: 'COMPLETADO' as EstadoTurno },
    { cliente: c3, barbero: b1, servicio: s1, offset: -3, hora: '16:00', estado: 'COMPLETADO' as EstadoTurno },
    { cliente: c5, barbero: b3, servicio: s4, offset: -3, hora: '17:00', estado: 'COMPLETADO' as EstadoTurno },
    // Hace 2 días
    { cliente: c6, barbero: b1, servicio: s6, offset: -2, hora: '09:00', estado: 'COMPLETADO' as EstadoTurno },
    { cliente: c7, barbero: b4, servicio: s5, offset: -2, hora: '10:30', estado: 'NO_ASISTIO' as EstadoTurno },
    { cliente: c1, barbero: b2, servicio: s3, offset: -2, hora: '12:00', estado: 'COMPLETADO' as EstadoTurno }
  ];

  const turnosCreados: { id: string; precio: number; barberoId: string; clienteId: string; servicioId: string; fecha: Date }[] = [];

  for (const t of turnosData) {
    const creado = await prisma.turno.create({
      data: {
        barberiaId: barberia.id,
        clienteId: t.cliente.id,
        barberoId: t.barbero.id,
        servicioId: t.servicio.id,
        fecha: new Date(`${hoyISO(t.offset)}T00:00:00`),
        horaInicio: t.hora,
        horaFin: t.hora, // se recalcula abajo
        precio: Number(t.servicio.precio),
        estado: t.estado,
        observaciones: null
      }
    });
    turnosCreados.push({
      id: creado.id,
      precio: Number(t.servicio.precio),
      barberoId: t.barbero.id,
      clienteId: t.cliente.id,
      servicioId: t.servicio.id,
      fecha: creado.fecha
    });
  }

  // Corregir horaFin según duración del servicio
  for (const t of turnosData) {
    const turno = await prisma.turno.findFirst({
      where: { barberiaId: barberia.id, horaInicio: t.hora, fecha: new Date(`${hoyISO(t.offset)}T00:00:00`) },
      include: { servicio: true }
    });
    if (turno) {
      const [h, m] = turno.horaInicio.split(':').map(Number);
      const total = h * 60 + m + turno.servicio.duracionMinutos;
      const horaFin = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
      await prisma.turno.update({ where: { id: turno.id }, data: { horaFin } });
    }
  }

  // ===== Ventas =====
  const ventasData = [
    { cliente: c1, barbero: b1, turnoOffset: 0, turnoHora: '09:00', total: 30000, forma: 'EFECTIVO' as FormaPago, dia: 0, itemServicio: s1, cantidad: 1 },
    { cliente: c2, barbero: b2, turnoOffset: 0, turnoHora: '10:00', total: 20000, forma: 'TRANSFERENCIA' as FormaPago, dia: 0, itemServicio: s3, cantidad: 1 },
    { cliente: c1, barbero: b1, turnoOffset: -3, turnoHora: '10:00', total: 50000, forma: 'TARJETA' as FormaPago, dia: -3, itemServicio: s2, cantidad: 1 },
    { cliente: c2, barbero: b2, turnoOffset: -3, turnoHora: '11:00', total: 30000, forma: 'EFECTIVO' as FormaPago, dia: -3, itemServicio: s1, cantidad: 1 },
    { cliente: c3, barbero: b1, turnoOffset: -3, turnoHora: '16:00', total: 30000, forma: 'EFECTIVO' as FormaPago, dia: -3, itemServicio: s1, cantidad: 1 },
    { cliente: c5, barbero: b3, turnoOffset: -3, turnoHora: '17:00', total: 25000, forma: 'EFECTIVO' as FormaPago, dia: -3, itemServicio: s4, cantidad: 1 },
    { cliente: c6, barbero: b1, turnoOffset: -2, turnoHora: '09:00', total: 60000, forma: 'TARJETA' as FormaPago, dia: -2, itemServicio: s6, cantidad: 1 },
    { cliente: c1, barbero: b2, turnoOffset: -2, turnoHora: '12:00', total: 20000, forma: 'TRANSFERENCIA' as FormaPago, dia: -2, itemServicio: s3, cantidad: 1 }
  ];

  for (const v of ventasData) {
    const turno = await prisma.turno.findFirst({
      where: { barberiaId: barberia.id, horaInicio: v.turnoHora, fecha: new Date(`${hoyISO(v.turnoOffset)}T00:00:00`) }
    });

    const venta = await prisma.venta.create({
      data: {
        barberiaId: barberia.id,
        clienteId: v.cliente.id,
        barberoId: v.barbero.id,
        turnoId: turno?.id ?? null,
        subtotal: v.total,
        descuento: 0,
        total: v.total,
        formaPago: v.forma,
        estado: 'PAGADA',
        createdAt: new Date(`${hoyISO(v.dia)}T12:00:00`)
      }
    });

    await prisma.detalleVenta.create({
      data: {
        ventaId: venta.id,
        servicioId: v.itemServicio.id,
        cantidad: v.cantidad,
        precioUnitario: v.total,
        subtotal: v.total
      }
    });
  }

  // ===== Venta manual con producto (hoy, sin turno) =====
  const ventaManual = await prisma.venta.create({
    data: {
      barberiaId: barberia.id,
      clienteId: c4.id,
      barberoId: null,
      subtotal: 85000,
      descuento: 5000,
      total: 80000,
      formaPago: 'EFECTIVO',
      estado: 'PAGADA',
      createdAt: new Date(`${hoyISO(0)}T16:00:00`)
    }
  });

  await prisma.detalleVenta.createMany({
    data: [
      { ventaId: ventaManual.id, productoId: p1.id, cantidad: 1, precioUnitario: 45000, subtotal: 45000 },
      { ventaId: ventaManual.id, servicioId: s5.id, cantidad: 1, precioUnitario: 40000, subtotal: 40000 }
    ]
  });

  // Descontar stock de productos vendidos
  await prisma.producto.update({ where: { id: p1.id }, data: { stock: { decrement: 1 } } });

  console.log('✅ Seed completado');
  console.log('   Barbería: Barber Studio');
  console.log('   Admin: admin@barberstudio.com / Admin123!');
  console.log('   Recepción: recepcion@barberstudio.com / Recepcion123!');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
