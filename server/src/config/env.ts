import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

// Buscar .env en varias rutas candidatas (dev con tsx, prod compilado, cwd distinto)
const candidatos = [
  path.resolve(__dirname, '../../.env'), // src/config → server/
  path.resolve(__dirname, '../../../.env'), // dist/src/config → server/
  path.resolve(process.cwd(), '.env'), // cwd actual
  path.resolve(process.cwd(), 'server/.env') // cwd raíz del monorepo
];
const envPath = candidatos.find((p) => fs.existsSync(p)) ?? candidatos[0];
dotenv.config({ path: envPath });

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? '',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? '',
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES ?? '2h',
  jwtRefreshExpires: process.env.JWT_REFRESH_EXPIRES ?? '7d',
  isProduction: (process.env.NODE_ENV ?? 'development') === 'production',
  isTest: (process.env.NODE_ENV ?? 'development') === 'test'
} as const;

if (!env.databaseUrl) {
  throw new Error('Falta DATABASE_URL en el archivo .env');
}

if (!env.jwtAccessSecret || !env.jwtRefreshSecret) {
  throw new Error('Faltan las claves JWT en el archivo .env');
}
