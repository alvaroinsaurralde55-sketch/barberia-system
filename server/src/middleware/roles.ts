import { NextFunction, Request, Response } from 'express';
import { ForbiddenError } from '../utils/errors';

export function requireRoles(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ForbiddenError('Debe iniciar sesión'));
      return;
    }
    if (!roles.includes(req.user.rol)) {
      next(new ForbiddenError('No tiene permisos para realizar esta acción'));
      return;
    }
    next();
  };
}

export const soloAdmin = requireRoles('ADMIN');
