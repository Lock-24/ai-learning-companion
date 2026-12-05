import type {
  DoubtApiResponse,
  DoubtHistoryItem,
  ResetApiResponse,
  TutorApiResponse,
} from '../../shared/types';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code?: string;

  constructor(message: string, statusCode: number, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function extractApiError(data: unknown, statusCode: number): { message: string; code?: string } {
  if (data && typeof data === 'object' && 'error' in data) {
    const errVal = (data as { error: unknown }).error;
    if (typeof errVal === 'string') {
      return { message: errVal };
    }
    if (errVal && typeof errVal === 'object') {
      const errObj = errVal as { message?: unknown; code?: unknown };
      if (typeof errObj.message === 'string') {
        return {
          message: errObj.message,
          code: typeof errObj.code === 'string' ? errObj.code : undefined,
        };
      }
    }
  }
  return { message: `Request failed with status ${statusCode}.` };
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

  const rawText = await response.text();
  let data: unknown = null;
  if (rawText.trim().length > 0) {
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new ApiClientError(
        `Server returned a non-JSON response (HTTP ${response.status}).`,
        response.status,
        'INVALID_JSON_RESPONSE'
      );
    }
  } else {
    throw new ApiClientError(
      `Server returned an empty response (HTTP ${response.status}).`,
      response.status,
      'EMPTY_RESPONSE'
    );
  }

  if (!response.ok || (data && typeof data === 'object' && (data as { success?: unknown }).success === false)) {
    const extracted = extractApiError(data, response.status);
    throw new ApiClientError(extracted.message, response.status, extracted.code);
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
