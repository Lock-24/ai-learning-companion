import type {
  DoubtApiResponse,
  DoubtHistoryItem,
  ResetApiResponse,
  TutorApiResponse,
} from '../../shared/types';

export class ApiClientError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
  }
}

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(body),
  });

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    throw new ApiClientError('Received an unreadable response from the server.', response.status);
  }

  if (!response.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}.`;
    throw new ApiClientError(errMsg, response.status);
  }

  return data as T;
}

export function submitTutorTurn(params: {
  message: string;
  sessionId?: string;
  sessionToken?: string;
}): Promise<TutorApiResponse> {
  return postJson<TutorApiResponse>('/api/tutor', params);
}

export function requestShowSolution(params: {
  sessionId?: string;
  sessionToken?: string;
}): Promise<TutorApiResponse> {
  return postJson<TutorApiResponse>('/api/solution', params);
}

export function resetTutorRun(params: {
  sessionId?: string;
  sessionToken?: string;
}): Promise<ResetApiResponse> {
  return postJson<ResetApiResponse>('/api/reset', params);
}

export function askDoubtAssistant(params: {
  question: string;
  history: DoubtHistoryItem[];
}): Promise<DoubtApiResponse> {
  return postJson<DoubtApiResponse>('/api/doubt', params);
}

export async function fetchHealthStatus(signal?: AbortSignal): Promise<{
  status: string;
  aiConfigured: boolean;
  model: string;
}> {
  const response = await fetch('/api/health', { signal });
  if (!response.ok) {
    return { status: 'error', aiConfigured: false, model: 'unknown' };
  }
  return response.json();
}
