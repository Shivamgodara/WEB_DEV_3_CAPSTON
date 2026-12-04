import 'dotenv/config';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import { connectDatabase, disconnectDatabase, getDatabaseStatus } from './server/config/db.ts';
import { errorHandlerMiddleware, notFoundMiddleware } from './server/middleware/errorMiddleware.ts';
import adminRoutes from './server/routes/adminRoutes.ts';
import authRoutes from './server/routes/authRoutes.ts';
import bookingRoutes from './server/routes/bookingRoutes.ts';
import contactRoutes from './server/routes/contactRoutes.ts';
import eventRoutes from './server/routes/eventRoutes.ts';
import organizerRoutes from './server/routes/organizerRoutes.ts';
import { ensureDirectories } from './server/utils/fileHelper.ts';

async function startServer(): Promise<void> {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  ensureDirectories();
  await connectDatabase();

  app.set('trust proxy', 1);

  const allowedOrigins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  if (process.env.APP_URL) {
    try {
      allowedOrigins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS policy'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  app.use(morgan('dev'));
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded event banners
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  // Health & DB connectivity endpoint
  app.get('/api/health', (_req, res) => {
    const db = getDatabaseStatus();
    res.status(200).json({
      success: true,
      service: 'EventEase API',
      database: db,
    });
  });

  // Mount API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/organizers', organizerRoutes);
  app.use('/api/contact', contactRoutes);

  // Return 404 JSON for unmatched /api/* endpoints
  app.use('/api', notFoundMiddleware);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(errorHandlerMiddleware);

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[EventEase] Server running on http://0.0.0.0:${PORT}`);
  });

  const shutdown = async () => {
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[EventEase] Failed to start server:', err);
  process.exit(1);
});
