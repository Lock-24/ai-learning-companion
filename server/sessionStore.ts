import crypto from 'node:crypto';
import type { SessionState } from '../shared/types.js';

const sessionMap = new Map<string, SessionState>();
const retiredSessions = new Set<string>();
const MAX_SESSIONS = 1000;

let fallbackProcessSecret: string | null = null;

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) return configured;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    return crypto.createHash('sha256').update(`alc-session:${apiKey}`).digest('hex');
  }

  if (!fallbackProcessSecret) {
    fallbackProcessSecret = crypto.randomBytes(32).toString('hex');
  }
  return fallbackProcessSecret;
}

export function createFreshSession(): SessionState {
  const now = new Date().toISOString();
  return {
    sessionId: crypto.randomUUID(),
    turnCount: 0,
    hintCount: 0,
    clarificationUsed: false,
    status: 'in_progress',
    learningStatus: 'ready',
    solutionRevealed: false,
    understandingLevel: null,
    summary: null,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function signSessionToken(session: SessionState): string {
  const payload = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionState | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionState;
    if (
      !parsed ||
      typeof parsed.sessionId !== 'string' ||
      typeof parsed.turnCount !== 'number' ||
      typeof parsed.hintCount !== 'number' ||
      typeof parsed.clarificationUsed !== 'boolean' ||
      !Array.isArray(parsed.messages)
    ) {
      return null;
    }
    if (retiredSessions.has(parsed.sessionId)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookieToken(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';');
  for (const cookie of cookies) {
    const [rawName, ...rest] = cookie.trim().split('=');
    if (rawName === 'alc_session') {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export function resolveSession(opts: {
  sessionId?: string;
  sessionToken?: string;
  cookieHeader?: string;
}): { session: SessionState; isRetiredError: boolean } {
  const { sessionId, sessionToken, cookieHeader } = opts;

  if (sessionId && retiredSessions.has(sessionId)) {
    return { session: createFreshSession(), isRetiredError: true };
  }

  const fromMemory = sessionId ? sessionMap.get(sessionId) : undefined;
  const fromToken =
    verifySessionToken(sessionToken) ?? verifySessionToken(parseCookieToken(cookieHeader));

  if (fromMemory && fromToken && fromMemory.sessionId === fromToken.sessionId) {
    // Always keep whichever has progressed further so clients cannot roll back state
    const authoritative =
      fromMemory.turnCount >= fromToken.turnCount ? fromMemory : fromToken;
    return { session: cloneSession(authoritative), isRetiredError: false };
  }

  if (fromMemory) {
    return { session: cloneSession(fromMemory), isRetiredError: false };
  }

  if (fromToken) {
    if (retiredSessions.has(fromToken.sessionId)) {
      return { session: createFreshSession(), isRetiredError: true };
    }
    return { session: cloneSession(fromToken), isRetiredError: false };
  }

  const fresh = createFreshSession();
  return { session: fresh, isRetiredError: false };
}

export function saveSession(session: SessionState): { session: SessionState; sessionToken: string } {
  if (sessionMap.size >= MAX_SESSIONS && !sessionMap.has(session.sessionId)) {
    const oldestKey = sessionMap.keys().next().value;
    if (oldestKey) sessionMap.delete(oldestKey);
  }
  const cloned = cloneSession(session);
  sessionMap.set(cloned.sessionId, cloned);
  return {
    session: cloned,
    sessionToken: signSessionToken(cloned),
  };
}

export function retireSession(sessionId?: string): void {
  if (!sessionId) return;
  sessionMap.delete(sessionId);
  retiredSessions.add(sessionId);
  if (retiredSessions.size > MAX_SESSIONS) {
    const oldest = retiredSessions.values().next().value;
    if (oldest) retiredSessions.delete(oldest);
  }
}

export function clearAllSessionsForTests(): void {
  sessionMap.clear();
  retiredSessions.clear();
}

function cloneSession(s: SessionState): SessionState {
  return JSON.parse(JSON.stringify(s)) as SessionState;
}
