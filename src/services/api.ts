/**
 * API service for the SYM Developer Portal
 */
import axios from 'axios';

export const BASE_URL = import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? 'https://api.symedu.in' : 'http://127.0.0.1:8000');

// ── Portal API (JWT auth) ─────────────────────────────────────────────────────
export const portalApi = axios.create({
  baseURL: `${BASE_URL}/api/v1/dev-portal`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

portalApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('dev_access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

portalApi.interceptors.response.use(
  (res) => res,
  (err) => {
    // A wrong password is also a 401; the sign-in page shows that itself.
    if (err.response?.status === 401 && !err.config?.url?.startsWith('/auth/login/')) {
      localStorage.removeItem('dev_access_token');
      localStorage.removeItem('dev_refresh_token');
      localStorage.removeItem('dev_user');
      sessionStorage.setItem('dev_return_to', window.location.pathname + window.location.search);
      window.location.href = '/login?ended=1';
    }
    return Promise.reject(err);
  }
);

/** What went wrong, in words, from any response shape the server uses. */
export function errorText(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!axios.isAxiosError(err)) return fallback;
  if (!err.response) {
    return err.code === 'ECONNABORTED'
      ? 'The server took too long to answer. Please try again in a minute.'
      : 'We couldn’t reach the server. Check your internet connection and try again in a minute.';
  }
  if (err.response.status === 404) return fallback;
  const data = err.response.data;
  const first = (value: unknown): string | null => {
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.map(first).find(Boolean) ?? null;
    if (value && typeof value === 'object') {
      for (const [key, inner] of Object.entries(value)) {
        const text = first(inner);
        if (text) return ['non_field_errors', 'detail'].includes(key) || /^\d+$/.test(key) ? text : `${key.replace(/_/g, ' ')}: ${text}`;
      }
    }
    return null;
  };
  if (data && typeof data === 'object') return data.message || data.detail || first(data.errors) || fallback;
  return fallback;
}

// ── Auth helpers ──────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    portalApi.post('/auth/login/', { email, password }),
};

// ── Profile ───────────────────────────────────────────────────────────────────
export const profileApi = {
  get: () => portalApi.get('/profile/'),
  update: (data: Record<string, unknown>) => portalApi.patch('/profile/', data),
};

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardApi = {
  stats: () => portalApi.get('/dashboard/'),
};

// ── API Keys ──────────────────────────────────────────────────────────────────
export const apiKeyApi = {
  list: () => portalApi.get('/api-keys/'),
  create: (data: { label: string; mode: string; requests_per_minute: number }) =>
    portalApi.post('/api-keys/', data),
  update: (id: string, data: Record<string, unknown>) => portalApi.patch(`/api-keys/${id}/`, data),
  revoke: (id: string) => portalApi.delete(`/api-keys/${id}/`),
};

// ── Webhooks ──────────────────────────────────────────────────────────────────
export const webhookApi = {
  /** Defaults for interviews created with this key. Null turns one off. */
  save: (keyId: string, data: { webhook_url: string | null; webhook_events: string[] | null; return_url: string | null }) =>
    portalApi.patch(`/api-keys/${keyId}/`, data),
  test: (keyId: string) => portalApi.post(`/api-keys/${keyId}/test-webhook/`),
  resend: (deliveryId: string) => portalApi.post(`/webhook-deliveries/${deliveryId}/resend/`),
};

// ── Question Sets ─────────────────────────────────────────────────────────────
export const setApi = {
  list: () => portalApi.get('/sets/'),
  create: (data: Record<string, unknown>) => portalApi.post('/sets/', data),
  get: (id: string) => portalApi.get(`/sets/${id}/`),
  update: (id: string, data: Record<string, unknown>) => portalApi.patch(`/sets/${id}/`, data),
  delete: (id: string) => portalApi.delete(`/sets/${id}/`),
  // Questions
  listQuestions: (setId: string) => portalApi.get(`/sets/${setId}/questions/`),
  addQuestion: (setId: string, data: Record<string, unknown>) =>
    portalApi.post(`/sets/${setId}/questions/`, data),
  replaceQuestions: (setId: string, questions: Record<string, unknown>[]) =>
    portalApi.put(`/sets/${setId}/questions/`, { questions }),
  updateQuestion: (setId: string, qId: string, data: Record<string, unknown>) =>
    portalApi.patch(`/sets/${setId}/questions/${qId}/`, data),
  deleteQuestion: (setId: string, qId: string) =>
    portalApi.delete(`/sets/${setId}/questions/${qId}/`),
};

// ── Sessions ──────────────────────────────────────────────────────────────────
export const sessionApi = {
  list: (params?: Record<string, string>) => portalApi.get('/sessions/', { params }),
  get: (roomId: string) => portalApi.get(`/sessions/${roomId}/`),
  /**
   * Run or re-run Gemini analysis (server-side; allow up to 2 minutes).
   * Set regenerate: true when analysis_status is already DONE (replaces stored analysis).
   */
  runAnalysis: (roomId: string, opts?: { regenerate?: boolean }) =>
    portalApi.post(
      `/sessions/${roomId}/run-analysis/`,
      opts?.regenerate ? { regenerate: true } : {},
      { timeout: 120000 }
    ),
  /** Latest stored progress report for a session (timing / trajectory narrative). */
  getProgressReport: (roomId: string) => portalApi.get(`/sessions/${roomId}/progress-report/`, { timeout: 60000 }),
  /** Generate (or regenerate) a fresh progress report for this session. */
  runProgressReport: (roomId: string, opts?: { regenerate?: boolean }) =>
    portalApi.post(
      `/sessions/${roomId}/progress-report/run/`,
      opts?.regenerate ? { regenerate: true } : {},
      { timeout: 180000 }
    ),
};

// ── Progress reports (batch, JWT) ───────────────────────────────────────────
export const progressReportApi = {
  /** 1–5 COMPLETED session room UUIDs. May return 202 + poll listByBatch. */
  generate: (session_room_ids: string[]) =>
    portalApi.post('/progress-reports/', { session_room_ids }, { timeout: 180000 }),
  listByBatch: (batchId: string) =>
    portalApi.get('/progress-reports/', { params: { batch_id: batchId }, timeout: 30000 }),
  list: (params?: Record<string, string | number | undefined>) =>
    portalApi.get('/progress-reports/', { params, timeout: 30000 }),
  get: (reportId: string) => portalApi.get(`/progress-reports/${reportId}/`, { timeout: 60000 }),
  delete: (reportId: string) => portalApi.delete(`/progress-reports/${reportId}/`, { timeout: 30000 }),
};
