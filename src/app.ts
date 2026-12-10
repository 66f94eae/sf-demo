/**
 * @file Express application entry point serving static assets and SF Express API routes.
 * @author Leon
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { router } from './routes/sfRoute.js';

// Resolve __dirname and __filename under native ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT) || 3000;

// Serve static frontend files from the public directory
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use('/api/sf', router);

// Catch-all error handler for unhandled route or middleware errors
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled Express error:', err);
  const message = err instanceof Error ? err.message : 'Internal server error';
  res.status(500).json({ code: -1, msg: message });
});

const host = process.env.HOST || '127.0.0.1';
app.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}/index.html`);
});
