import { ReactNode } from 'react';

type BadgeTone = 'gray' | 'green' | 'red' | 'amber' | 'blue' | 'purple' | 'brand';

const tones: Record<BadgeTone, string> = {
  gray: 'bg-gray-100 text-gray-700',
  green: 'bg-emerald-100 text-emerald-800',
  red: 'bg-red-100 text-red-700',
  amber: 'bg-amber-100 text-amber-800',
  blue: 'bg-sky-100 text-sky-800',
  purple: 'bg-violet-100 text-violet-800',
  brand: 'bg-brand-100 text-brand-800'
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export default function Badge({ tone = 'gray', children, className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

// Mapa de estados de turno a colores suaves
export const estadoTurnoTone: Record<string, BadgeTone> = {
  PENDIENTE: 'amber',
  CONFIRMADO: 'blue',
  EN_ESPERA: 'purple',
  EN_ATENCION: 'brand',
  COMPLETADO: 'green',
  CANCELADO: 'red',
  NO_ASISTIO: 'gray'
};

export const estadoTurnoLabel: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADO: 'Confirmado',
  EN_ESPERA: 'En espera',
  EN_ATENCION: 'En atención',
  COMPLETADO: 'Completado',
  CANCELADO: 'Cancelado',
  NO_ASISTIO: 'No asistió'
};
