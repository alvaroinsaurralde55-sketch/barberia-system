import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import authRoutes from './modules/auth/auth.routes';
import routes from './modules/index.routes';
import { errorHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/auth';
import { tenantScope } from './middleware/tenant';

const app = express();

app.use(
  cors({
    origin: env.isProduction ? undefined : ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true
  })
);
app.use(express.json());
app.use(cookieParser());

// Rutas públicas
app.use('/api/auth', authRoutes);
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'barbersystem-api' });
});

// Rutas protegidas (todas requieren sesión + alcance de barbería)
app.use('/api', authMiddleware, tenantScope);

// Módulos de negocio
app.use('/api', routes);

app.use(errorHandler);

export default app;
