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
import { AUTH_COOKIE_NAME } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  const allowedOrigins = Array.from(
    new Set(
      [...env.clientOrigin.split(','), env.siteUrl]
        .map((o) => o.trim().replace(/\/$/, ''))
        .filter(Boolean)
    )
  );
  const isAllowedDevelopmentOrigin = (origin: string): boolean =>
    env.nodeEnv !== 'production' &&
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
          frameSrc: ["'self'", 'https://maps.google.com', 'https://www.google.com'],
          connectSrc:
            env.nodeEnv === 'production'
              ? ["'self'", ...allowedOrigins]
              : ["'self'", 'http://localhost:*', 'http://127.0.0.1:*', ...allowedOrigins],
        },
      },
    })
  );

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      const sameOrigin = origin && origin === `${req.protocol}://${req.get('host')}`;
      if (!origin || sameOrigin || allowedOrigins.includes(origin) || isAllowedDevelopmentOrigin(origin)) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(new Error('Origin not allowed by CORS policy.'));
    })
  );

  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', apiRateLimiter);

  // CSRF defense-in-depth for cookie-authenticated mutations
  const csrfGuard = (req: Request, res: Response, next: NextFunction): void => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      next();
      return;
    }
    const origin = req.headers.origin;
    const sameOrigin = origin && origin === `${req.protocol}://${req.get('host')}`;
    if (origin) {
      if (!sameOrigin && !allowedOrigins.includes(origin) && !isAllowedDevelopmentOrigin(origin)) {
        res.status(403).json({ error: 'Cross-site request blocked.' });
        return;
      }
      next();
      return;
    }
    // If Origin is omitted in production while using session cookie, verify Referer or custom AJAX header
    if (env.nodeEnv === 'production' && req.cookies?.[AUTH_COOKIE_NAME]) {
      const referer = req.headers.referer || '';
      const refererAllowed = allowedOrigins.some((o) => referer.startsWith(o));
      const hasAjaxHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
      if (!refererAllowed && !hasAjaxHeader) {
        res.status(403).json({ error: 'Missing required CSRF verification headers.' });
        return;
      }
    }
    next();
  };

  app.use('/api/admin', csrfGuard);
  app.use('/api/auth/logout', csrfGuard);
  app.use('/api/auth/logout-all', csrfGuard);
  app.use('/api/auth/change-password', csrfGuard);

  // Serve local dev uploads safely when Cloudinary is not configured
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'shri-dau-dada-guesthouse-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/admin', adminRoutes);

  // Explicit 404 for unknown API endpoints
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Dynamic robots.txt & sitemap.xml using configured SITE_URL or request host
  app.get('/robots.txt', (req, res) => {
    const base = env.siteUrl || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /upload-id/\n\nSitemap: ${base}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = env.siteUrl || `${req.protocol}://${req.get('host')}`;
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${base}/</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`
    );
  });

  // Serve built client in unified production deployments (404 status for unknown URLs)
  if (fs.existsSync(CLIENT_DIST)) {
    const KNOWN_SPA_PATHS = new Set(['/', '/privacy-policy', '/admin']);
    app.use(
      '/assets',
      express.static(path.join(CLIENT_DIST, 'assets'), { maxAge: '365d', immutable: true })
    );
    app.use(express.static(CLIENT_DIST, { maxAge: '1d', dotfiles: 'allow' }));
    app.get(/^(?!\/api\/|\/uploads\/).*/, (req, res) => {
      const isKnownRoute =
        KNOWN_SPA_PATHS.has(req.path) || /^\/upload-id\/[^/]+$/.test(req.path);
      res.status(isKnownRoute ? 200 : 404).sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  }

  // Global error handler (never leaks stack traces in production)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    const isClientError =
      err.message.includes('Invalid file type') ||
      err.message.includes('File too large') ||
      err.message.includes('Uploaded file content') ||
      err.message.includes('Unsupported image format');
    const status = isClientError ? 400 : err.message.includes('CORS') ? 403 : 500;
    if (env.nodeEnv !== 'production') {
      console.error('[server error]', err);
    }
    res.status(status).json({
      error: status < 500 ? err.message : 'An unexpected server error occurred.',
    });
  });

  return app;
}
