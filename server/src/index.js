import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/apiRoutes.js';
import { getHealth } from './controllers/apiController.js';
import { initDatabase } from './config/db.js';
import { ensureSeeded } from './services/scenarioStore.js';

// Load .env if present (works cleanly with or without dotenv installed)
try {
  const dotenv = await import('dotenv');
  dotenv.config();
} catch {
  // Fallback when running without dotenv (Node env vars still work)
}

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Flexible CORS configuration for local dev & free-tier frontend deployments (Vercel/Netlify/GitHub Pages)
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not permitted by CORS`));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));

// Required root health endpoint (Problem 2 specification)
app.get('/health', getHealth);

// All API routes under /api
app.use('/api', apiRoutes);

// 404 handler for unknown routes
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

// Global error handler (including malformed JSON bodies)
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  console.error('Unhandled API error:', err?.message || err);
  res.status(err?.status || 500).json({ error: err?.message || 'Internal server error.' });
});

async function start() {
  await initDatabase();
  await ensureSeeded();
  app.listen(PORT, () => {
    console.log(`CloudZen API running at http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start CloudZen API:', err);
  process.exit(1);
});
