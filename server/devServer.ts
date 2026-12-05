import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AiEvaluator } from './geminiClient';
import {
  handleHealthHttp,
  handleResetHttp,
  handleSolutionHttp,
  handleTutorHttp,
} from './httpHandlers';

export function createApp(customEvaluator?: AiEvaluator) {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (req, res) => handleHealthHttp(req, res));
  app.post('/api/tutor', (req, res) => void handleTutorHttp(req, res, customEvaluator));
  app.post('/api/solution', (req, res) => void handleSolutionHttp(req, res));
  app.post('/api/reset', (req, res) => void handleResetHttp(req, res));

  return app;
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  const port = Number(process.env.PORT) || 3001;
  const app = createApp();
  app.listen(port, () => {
    console.log(`AI Learning Companion API server listening on http://localhost:${port}`);
  });
}
