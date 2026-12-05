import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AiEvaluator } from './geminiClient.js';
import type { DoubtEvaluator } from './doubtAssistant.js';
import {
  handleDoubtHttp,
  handleHealthHttp,
  handleResetHttp,
  handleSolutionHttp,
  handleTutorHttp,
} from './httpHandlers.js';

export function createApp(
  customEvaluator?: AiEvaluator,
  customDoubtEvaluator?: DoubtEvaluator
) {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.all('/api/health', (req, res) => handleHealthHttp(req, res));
  app.all('/api/tutor', (req, res) => void handleTutorHttp(req, res, customEvaluator));
  app.all('/api/solution', (req, res) => void handleSolutionHttp(req, res));
  app.all('/api/reset', (req, res) => void handleResetHttp(req, res));
  app.all('/api/doubt', (req, res) => void handleDoubtHttp(req, res, customDoubtEvaluator));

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
