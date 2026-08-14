import { prisma } from '../../lib/prisma';
import { AppError, ConflictError, NotFoundError } from '../../utils/errors';

export interface DisponibilidadInput {
  barberiaId: string;
  barberoId: string;
  servicioId: string;
  clienteId: string;
  fecha: string; // AAAA-MM-DD
  horaInicio: string; // HH:MM
  duracionMinutos: number;
  turnoIdExcluido?: string;
  soloHorarioLaboral?: boolean;
}

/**
 * Valida todos los requisitos para reservar un turno:
 * 1. Cliente existe y está activo
 * 2. Barbero existe y está activo
 * 3. Servicio existe, está activo y pertenece a la barbería
 * 4. Horario laboral del barbero
 * 5. Sin solapamiento con otros turnos
 */
export async function validarDisponibilidad(input: DisponibilidadInput): Promise<{
  barberoOk: boolean;
  servicioOk: boolean;
  clienteOk: boolean;
  horarioLaboralOk: boolean;
  sinSolapamiento: boolean;
}> {
  const { barberiaId, barberoId, servicioId, clienteId, fecha, horaInicio, duracionMinutos, turnoIdExcluido } = input;

  const [cliente, barbero, servicio] = await Promise.all([
    prisma.cliente.findFirst({ where: { id: clienteId, barberiaId } }),
    prisma.barbero.findFirst({ where: { id: barberoId, barberiaId } }),
    prisma.servicio.findFirst({ where: { id: servicioId, barberiaId } })
  ]);

  if (!cliente) throw new NotFoundError('El cliente seleccionado no existe');
  if (!cliente.activo) throw new ConflictError('El cliente seleccionado está desactivado');
  if (!barbero) throw new NotFoundError('El barbero seleccionado no existe');
  if (!servicio) throw new NotFoundError('El servicio seleccionado no existe');

  const clienteOk = true;
  const barberoOk = barbero.activo;
  const servicioOk = servicio.activo;

  if (!barberoOk) throw new ConflictError('El barbero seleccionado está desactivado');
  if (!servicioOk) throw new ConflictError('El servicio seleccionado está desactivado');

  // --- Horario laboral del barbero ---
  const horario = (barbero.horarioTrabajo ?? null) as
    | { lunes?: boolean; martes?: boolean; miercoles?: boolean; jueves?: boolean; viernes?: boolean; sabado?: boolean; domingo?: boolean; horaInicio?: string; horaFin?: string }
    | null;

  let horarioLaboralOk = true;
  const diaSemana = new Date(`${fecha}T00:00:00`).getDay(); // 0=domingo
  const dias = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

  const [hi, mi] = horaInicio.split(':').map(Number);
  const horaTurno = hi * 60 + mi;
  const horaTurnoFin = horaTurno + duracionMinutos;

  if (horario && horario[dias[diaSemana] as keyof typeof horario] === false) {
    horarioLaboralOk = false;
    throw new ConflictError('El barbero no trabaja ese día de la semana');
  }

  if (horario && typeof horario.horaInicio === 'string' && typeof horario.horaFin === 'string') {
    const [h0, m0] = horario.horaInicio.split(':').map(Number);
    const [h1, m1] = horario.horaFin.split(':').map(Number);
    const inicio = h0 * 60 + m0;
    const fin = h1 * 60 + m1;

    if (horaTurno < inicio || horaTurnoFin > fin) {
      horarioLaboralOk = false;
      throw new ConflictError(`El horario laboral del barbero es de ${horario.horaInicio} a ${horario.horaFin}`);
    }
  }

  // --- Solapamiento ---
  const fechaDate = new Date(`${fecha}T00:00:00`);

  const solapados = await prisma.turno.findMany({
    where: {
      barberiaId,
      barberoId,
      fecha: fechaDate,
      estado: { notIn: ['CANCELADO', 'NO_ASISTIO'] },
      ...(turnoIdExcluido ? { id: { not: turnoIdExcluido } } : {})
    }
  });

  const solapa = solapados.some((t) => {
    const [a0, b0] = t.horaInicio.split(':').map(Number);
    const [a1, b1] = t.horaFin.split(':').map(Number);
    const tInicio = a0 * 60 + b0;
    const tFin = a1 * 60 + b1;
    return horaTurno < tFin && horaTurnoFin > tInicio;
  });

  if (solapa) {
    throw new ConflictError('El barbero seleccionado ya tiene un turno en ese horario');
  }

  return { barberoOk, servicioOk, clienteOk, horarioLaboralOk, sinSolapamiento: true };
}

export function calcularHoraFin(horaInicio: string, duracionMinutos: number): string {
  const [hi, mi] = horaInicio.split(':').map(Number);
  const total = hi * 60 + mi + duracionMinutos;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function validarRangoHorario(horaInicio: string): void {
  if (horaInicio < '07:00' || horaInicio > '22:00') {
    throw new AppError(400, 'El horario debe estar entre las 07:00 y las 22:00');
  }
}
