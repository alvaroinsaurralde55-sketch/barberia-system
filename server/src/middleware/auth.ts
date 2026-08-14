import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { UnauthorizedError } from '../utils/errors';

export interface AuthUser {
  id: string;
  barberiaId: string;
  rol: string;
  nombre: string;
  email: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function authMiddleware(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedError('Debe iniciar sesión para acceder');
    }

    const token = header.slice(7);
    let payload: jwt.JwtPayload;
    try {
      payload = jwt.verify(token, env.jwtAccessSecret) as jwt.JwtPayload;
    } catch {
      throw new UnauthorizedError('Sesión expirada o inválida');
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id: payload.sub as string },
      select: { id: true, barberiaId: true, rol: true, nombre: true, email: true, activo: true }
    });

    if (!usuario || !usuario.activo) {
      throw new UnauthorizedError('Usuario no encontrado o desactivado');
    }

    req.user = {
      id: usuario.id,
      barberiaId: usuario.barberiaId,
      rol: usuario.rol,
      nombre: usuario.nombre,
      email: usuario.email
    };
    next();
  } catch (err) {
    next(err);
  }
}
