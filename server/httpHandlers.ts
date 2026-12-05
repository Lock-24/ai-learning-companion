import type { AiEvaluator } from './geminiClient';
import {
  DoubtValidationError,
  handleDoubtQuestion,
  type DoubtEvaluator,
} from './doubtAssistant';
import { checkRateLimit } from './rateLimit';
import { parseCookieToken, resolveSession, verifySessionToken } from './sessionStore';
import {
  TutorValidationError,
  handleResetSession,
  handleShowSolution,
  handleTutorTurn,
} from './tutorEngine';

export interface ApiRequestLike {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

export interface ApiResponseLike {
  setHeader(name: string, value: string | string[]): unknown;
  status(code: number): ApiResponseLike;
  json(body: unknown): unknown;
}

function getHeader(req: ApiRequestLike, name: string): string | undefined {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0];
  return val;
}

function getClientIp(req: ApiRequestLike): string {
  const fwd = getHeader(req, 'x-forwarded-for');
  if (fwd) {
    return fwd.split(',')[0]?.trim() || 'unknown';
  }
  return req.socket?.remoteAddress || 'local';
}

function parseBody(req: ApiRequestLike): Record<string, unknown> {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  if (typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  return {};
}

function setSessionCookie(res: ApiResponseLike, token: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `alc_session=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=86400',
  ];
  if (isProd) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function applySecurityHeaders(res: ApiResponseLike): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store');
}

function enforcePostAndRateLimit(req: ApiRequestLike, res: ApiResponseLike): boolean {
  applySecurityHeaders(res);
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return false;
  }
  const rate = checkRateLimit(getClientIp(req));
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    res.status(429).json({
      error: `Too many requests. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
    });
    return false;
  }
  return true;
}

export async function handleTutorHttp(
  req: ApiRequestLike,
  res: ApiResponseLike,
  evaluator?: AiEvaluator
): Promise<void> {
  if (!enforcePostAndRateLimit(req, res)) return;

  try {
    const body = parseBody(req);
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId : undefined;
    const sessionToken = typeof body.sessionToken === 'string' ? body.sessionToken : undefined;
    const cookieHeader = getHeader(req, 'cookie');

    const resolved = resolveSession({ sessionId, sessionToken, cookieHeader });
    if (resolved.isRetiredError) {
      res.status(409).json({
        error: 'This learning run has been reset. Please use the new session to continue.',
      });
      return;
    }

    const result = await handleTutorTurn(resolved.session, body.message, evaluator);
    setSessionCookie(res, result.sessionToken);
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof TutorValidationError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({
      error: 'An unexpected server error occurred while evaluating your response.',
    });
  }
}

export async function handleSolutionHttp(
  req: ApiRequestLike,
  res: ApiResponseLike
): Promise<void> {
  if (!enforcePostAndRateLimit(req, res)) return;

  try {
    const body = parseBody(req);
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId : undefined;
    const sessionToken = typeof body.sessionToken === 'string' ? body.sessionToken : undefined;
    const cookieHeader = getHeader(req, 'cookie');

    const resolved = resolveSession({ sessionId, sessionToken, cookieHeader });
    if (resolved.isRetiredError) {
      res.status(409).json({
        error: 'This learning run has been reset. Please start a new run first.',
      });
      return;
    }

    const result = handleShowSolution(resolved.session);
    setSessionCookie(res, result.sessionToken);
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof TutorValidationError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({
      error: 'An unexpected server error occurred while loading the worked solution.',
    });
  }
}

export async function handleResetHttp(
  req: ApiRequestLike,
  res: ApiResponseLike
): Promise<void> {
  if (!enforcePostAndRateLimit(req, res)) return;

  try {
    const body = parseBody(req);
    const bodySessionId = typeof body.sessionId === 'string' ? body.sessionId : undefined;
    const bodyToken = typeof body.sessionToken === 'string' ? body.sessionToken : undefined;
    const cookieToken = parseCookieToken(getHeader(req, 'cookie'));

    const tokenSession = verifySessionToken(bodyToken) ?? verifySessionToken(cookieToken);
    const oldSessionId = bodySessionId ?? tokenSession?.sessionId;

    const result = handleResetSession(oldSessionId);
    setSessionCookie(res, result.sessionToken);
    res.status(200).json(result);
  } catch {
    res.status(500).json({
      error: 'Unable to reset the learning session right now.',
    });
  }
}

export function handleHealthHttp(req: ApiRequestLike, res: ApiResponseLike): void {
  applySecurityHeaders(res);
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed. Use GET.' });
    return;
  }
  const key = process.env.GEMINI_API_KEY?.trim();
  res.status(200).json({
    status: 'ok',
    aiConfigured: Boolean(key && key !== 'your_gemini_api_key_here'),
    model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
  });
}

export async function handleDoubtHttp(
  req: ApiRequestLike,
  res: ApiResponseLike,
  evaluator?: DoubtEvaluator
): Promise<void> {
  if (!enforcePostAndRateLimit(req, res)) return;

  try {
    const body = parseBody(req);
    const result = await handleDoubtQuestion(body.question, body.history, evaluator);
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof DoubtValidationError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({
      error: 'An unexpected server error occurred while answering your question.',
    });
  }
}
