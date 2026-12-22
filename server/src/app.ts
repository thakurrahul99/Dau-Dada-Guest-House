import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { UPLOADS_DIR } from './config/cloudinary.js';
import { apiRateLimiter } from './middleware/rateLimiters.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
          frameSrc: ["'self'", 'https://maps.google.com', 'https://www.google.com'],
          connectSrc: ["'self'"],
        },
      },
    })
  );

  const allowedOrigins = env.clientOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      const sameOrigin = origin && origin === `${req.protocol}://${req.get('host')}`;
      if (!origin || sameOrigin || allowedOrigins.includes(origin)) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(new Error('Origin not allowed by CORS policy.'));
    })
  );

  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', apiRateLimiter);

  // Serve local dev uploads safely when Cloudinary is not configured
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'shri-dau-dada-guesthouse-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/admin', adminRoutes);

  // Serve built client in unified production deployments
  if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST, { maxAge: '1d' }));
    app.get(/^(?!\/api\/|\/uploads\/).*/, (_req, res) => {
      res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  }

  // Global error handler (never leaks stack traces in production)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.message.includes('Invalid file type') || err.message.includes('File too large')
      ? 400
      : 500;
    if (env.nodeEnv !== 'production') {
      console.error('[server error]', err);
    }
    res.status(status).json({
      error: status === 400 ? err.message : 'An unexpected server error occurred.',
    });
  });

  return app;
}
