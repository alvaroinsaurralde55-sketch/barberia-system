import { NextFunction, Request, Response } from 'express';

/**
 * Alcance por barbería: asegura que cualquier query se limite a la barbería
 * del usuario autenticado. Prepara multi-tenancy: en V2 solo habrá que
 * quitar la barbería "por defecto" y este middleware ya aplica el filtro.
 */
export function tenantScope(req: Request, _res: Response, next: NextFunction): void {
  const barberiaId = req.user?.barberiaId;
  if (!barberiaId) {
    next(new Error('No se pudo determinar el alcance de la barbería'));
    return;
  }
  req.barberiaId = barberiaId;
  next();
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      barberiaId?: string;
    }
  }
}
