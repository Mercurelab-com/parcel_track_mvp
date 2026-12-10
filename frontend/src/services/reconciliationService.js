import { API_BASE_URL } from './api';

export class ReconciliationApiError extends Error {
  constructor(message, status = 0, type = 'CLIENT_ERROR') {
    super(message);
    this.name = 'ReconciliationApiError';
    this.status = status;
    this.type = type;
  }
}

function extractDetail(detail, fallback) {
  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const parts = detail
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const msg =
          typeof item.msg === 'string'
            ? item.msg.replace(/^Value error,\s*/i, '')
            : 'Invalid value';
        const loc = Array.isArray(item.loc) ? item.loc : [];
        const field = loc.length > 0 ? String(loc[loc.length - 1]) : null;
        return field && field !== 'body'
          ? `${field.replace(/_/g, ' ')}: ${msg}`
          : msg;
      })
      .filter(Boolean);
    if (parts.length > 0) return parts.join(' • ');
  }
  return fallback;
}

async function requestJson(path, options = {}, fallbackError = 'Request failed.') {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new ReconciliationApiError(
      'Unable to connect to the ParcelTrack server. Please verify the backend service is running.',
      0,
      'NETWORK_ERROR'
    );
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = extractDetail(errorData.detail, fallbackError);
    const type =
      response.status === 400 || response.status === 422
        ? 'VALIDATION_ERROR'
        : response.status >= 500
        ? 'SERVER_ERROR'
        : 'CLIENT_ERROR';
    throw new ReconciliationApiError(message, response.status, type);
  }

  return response.json();
}

export async function getReconciliationSummary(branchName = null) {
  const query = branchName
    ? `?branch_name=${encodeURIComponent(branchName)}`
    : '';
  return requestJson(
    `/api/v1/reconciliation/summary${query}`,
    { method: 'GET' },
    'Unable to load daily cash reconciliation summary.'
  );
}

export async function listShiftReconciliations() {
  return requestJson(
    '/api/v1/reconciliation/shifts',
    { method: 'GET' },
    'Unable to load shift audit history.'
  );
}

export async function closeShiftReconciliation(payload) {
  return requestJson(
    '/api/v1/reconciliation/shifts',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Unable to close shift reconciliation.'
  );
}
