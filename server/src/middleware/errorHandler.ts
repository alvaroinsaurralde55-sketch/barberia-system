import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  // Errores de validación Zod (detectar por forma, no instanceof, por duplicados de Zod)
  const esZodError = (err as { name?: string; errors?: unknown[] })?.name === 'ZodError' || Array.isArray((err as { errors?: unknown[] })?.errors);
  if (esZodError) {
    const zodErr = err as { errors: Array<{ path: (string | number)[]; message: string }> };
    res.status(400).json({
      message: 'Datos inválidos',
      errors: zodErr.errors.map((e) => ({ path: e.path.join('.'), message: e.message }))
    });
    return;
  }

  // Errores de negocio conocidos
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message, details: err.details });
    return;
  }

  // Errores de Prisma conocidos
  const prismaError = err as { code?: string; meta?: { target?: string[] } };
  if (prismaError?.code === 'P2002') {
    const target = prismaError?.meta?.target ?? [];
    if (target.includes('cedula')) {
      res.status(409).json({ message: 'Ya existe un cliente registrado con esa cédula' });
      return;
    }
    res.status(409).json({ message: 'Ya existe un registro con ese dato (email duplicado, etc.)' });
    return;
  }
  if (prismaError?.code === 'P2003') {
    res.status(400).json({ message: 'La operación viola una relación de datos existente' });
    return;
  }
  if (prismaError?.code === 'P2025') {
    res.status(404).json({ message: 'El registro solicitado no existe' });
    return;
  }

  // Error interno: registrar en consola/servidor, no exponer al cliente
  console.error('[ERROR]', err);

  if (process.env.NODE_ENV === 'production') {
    res.status(500).json({ message: 'Ocurrió un error inesperado. Intente nuevamente.' });
  } else {
    res.status(500).json({
      message: 'Ocurrió un error inesperado',
      detail: err instanceof Error ? err.message : String(err)
    });
  }
}
