import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../server/devServer';
import type { AiEvaluator } from '../server/geminiClient';
import { clearAllSessionsForTests } from '../server/sessionStore';
import { resetRateLimiterForTests } from '../server/rateLimit';

const mockEvaluator: AiEvaluator = async (ctx) => {
  if (/mid\s*=?\s*4.*mid\s*=?\s*6.*mid\s*=?\s*5/is.test(ctx.learnerMessage)) {
    return {
      classification: 'answer',
      isCorrect: true,
      isPartial: false,
      recommendedAction: 'summary',
      misconception: null,
      message: 'Great job! Complete Binary Search trace confirmed.',
      understood: ['Full trace from low=0, high=8 to index 5 in 3 inspections.'],
      toImprove: [],
      assessmentExplanation: 'Accurate trace demonstrated.',
      nextStepRecommendation: 'Trace searching for an absent target such as 25.',
    };
  }
  return {
    classification: 'answer',
    isCorrect: false,
    isPartial: false,
    recommendedAction: 'hint',
    misconception: 'Missing middle-index steps',
    message: `Hint ${ctx.nextHintNumberIfIncorrect ?? 1}: Check floor((low + high) / 2).`,
    understood: [],
    toImprove: ['Show each mid calculation and boundary update.'],
    assessmentExplanation: 'Incomplete trace.',
    nextStepRecommendation: 'Compute the middle index first.',
  };
};

describe('Express & Serverless HTTP API Integration', () => {
  beforeEach(() => {
    clearAllSessionsForTests();
    resetRateLimiterForTests();
  });

  it('GET /api/health returns ok without exposing any API key', async () => {
    const app = createApp(mockEvaluator);
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(JSON.stringify(res.body)).not.toContain('AIza');
  });

  it('supports multi-turn session via /api/tutor, /api/solution, and /api/reset', async () => {
    const app = createApp(mockEvaluator);

    const t1 = await request(app)
      .post('/api/tutor')
      .send({ message: 'I will check every item one by one.' });
    expect(t1.status).toBe(200);
    expect(t1.body.success).toBe(true);
    expect(t1.body.answer).toBeTruthy();
    expect(t1.body.turnCount).toBe(1);
    expect(t1.body.hintCount).toBe(1);
    expect(t1.body.type).toBe('hint');

    const t2 = await request(app).post('/api/tutor').send({
      sessionId: t1.body.sessionId,
      sessionToken: t1.body.sessionToken,
      message: 'low=0, high=8, mid=4 (23), low=5, mid=6 (38), high=5, mid=5 (31), 3 inspected',
    });
    expect(t2.status).toBe(200);
    expect(t2.body.turnCount).toBe(2);
    expect(t2.body.understandingLevel).toBe('DEVELOPING');
    expect(t2.body.nextAction).toBe('completed');

    // Submitting to completed session returns 409
    const t3 = await request(app).post('/api/tutor').send({
      sessionId: t2.body.sessionId,
      sessionToken: t2.body.sessionToken,
      message: 'Another turn',
    });
    expect(t3.status).toBe(409);

    // Resetting creates fresh session and retires old one
    const reset = await request(app).post('/api/reset').send({
      sessionId: t2.body.sessionId,
      sessionToken: t2.body.sessionToken,
    });
    expect(reset.status).toBe(200);
    expect(reset.body.turnCount).toBe(0);
    expect(reset.body.hintCount).toBe(0);

    // Show Solution works on the fresh session
    const sol = await request(app).post('/api/solution').send({
      sessionId: reset.body.sessionId,
      sessionToken: reset.body.sessionToken,
    });
    expect(sol.status).toBe(200);
    expect(sol.body.solutionRevealed).toBe(true);
    expect(sol.body.understandingLevel).toBe('GETTING STARTED');
  });

  it('rejects oversized input with 400', async () => {
    const app = createApp(mockEvaluator);
    const res = await request(app)
      .post('/api/tutor')
      .send({ message: 'a'.repeat(2500) });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toContain('too long');
  });

  it('sets defensive security headers and enforces HTTP methods', async () => {
    const app = createApp(mockEvaluator);

    const healthRes = await request(app).get('/api/health');
    expect(healthRes.headers['x-content-type-options']).toBe('nosniff');
    expect(healthRes.headers['x-frame-options']).toBe('DENY');
    expect(healthRes.headers['cache-control']).toBe('no-store');

    const badHealth = await request(app).post('/api/health');
    expect(badHealth.status).toBe(405);

    const badTutor = await request(app).get('/api/tutor');
    expect(badTutor.status).toBe(405);

    const badDoubt = await request(app).get('/api/doubt');
    expect(badDoubt.status).toBe(405);
  });

  it('enforces per-IP rate limiting with 429 and Retry-After', async () => {
    const app = createApp(mockEvaluator);
    for (let i = 0; i < 45; i += 1) {
      const ok = await request(app).post('/api/reset').send({});
      expect(ok.status).toBe(200);
    }

    const blocked = await request(app).post('/api/reset').send({});
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeDefined();
  });
});
