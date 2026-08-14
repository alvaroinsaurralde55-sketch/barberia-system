import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { loginSchema } from 'shared';
import { prisma } from '../../lib/prisma';
import { env } from '../../config/env';
import { AppError, UnauthorizedError } from '../../utils/errors';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from './token.service';

export async function login(req: Request, res: Response): Promise<void> {
  const data = loginSchema.parse(req.body);

  const usuario = await prisma.usuario.findUnique({
    where: { email: data.email.toLowerCase() }
  });

  if (!usuario) {
    throw new UnauthorizedError('Credenciales incorrectas');
  }
  if (!usuario.activo) {
    throw new UnauthorizedError('Su usuario está desactivado. Contacte al administrador.');
  }

  const passwordOk = await bcrypt.compare(data.password, usuario.passwordHash);
  if (!passwordOk) {
    throw new UnauthorizedError('Credenciales incorrectas');
  }

  const payload = { sub: usuario.id, barberiaId: usuario.barberiaId, rol: usuario.rol };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    accessToken,
    user: {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol
    }
  });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) {
    throw new UnauthorizedError('No hay sesión activa');
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new UnauthorizedError('Sesión expirada. Vuelva a iniciar sesión.');
  }

  const usuario = await prisma.usuario.findUnique({
    where: { id: payload.sub },
    select: { id: true, barberiaId: true, rol: true, nombre: true, email: true, activo: true }
  });

  if (!usuario || !usuario.activo) {
    throw new UnauthorizedError('Usuario no encontrado o desactivado');
  }

  const newPayload = { sub: usuario.id, barberiaId: usuario.barberiaId, rol: usuario.rol };
  const accessToken = generateAccessToken(newPayload);

  res.json({
    accessToken,
    user: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
  });
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('refreshToken');
  res.json({ message: 'Sesión cerrada correctamente' });
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'No autenticado');
  }
  res.json({ user: req.user });
}
