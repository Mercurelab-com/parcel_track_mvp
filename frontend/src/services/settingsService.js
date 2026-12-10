import { API_BASE_URL } from './api';

export class SettingsApiError extends Error {
  constructor(message, status = 0, type = 'CLIENT_ERROR') {
    super(message);
    this.name = 'SettingsApiError';
    this.status = status;
    this.type = type;
  }
}

function extractErrorMessage(detail, fallback) {
  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const msg =
          typeof item.msg === 'string'
            ? item.msg.replace(/^Value error,\s*/i, '')
            : 'Invalid value';
        const loc = Array.isArray(item.loc) ? item.loc : [];
        const field = loc.length > 0 ? String(loc[loc.length - 1]) : null;
        return field && field !== 'body' ? `${field.replace(/_/g, ' ')}: ${msg}` : msg;
      })
      .filter(Boolean);
    if (messages.length > 0) return messages.join(' • ');
  }
  return fallback;
}

async function requestJson(path, options = {}, fallbackError = 'Request failed.') {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new SettingsApiError(
      'Unable to reach the ParcelTrack backend service.',
      0,
      'NETWORK_ERROR'
    );
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = extractErrorMessage(errorData.detail, fallbackError);
    const type =
      response.status === 400 || response.status === 422
        ? 'VALIDATION_ERROR'
        : response.status >= 500
        ? 'SERVER_ERROR'
        : 'CLIENT_ERROR';
    throw new SettingsApiError(message, response.status, type);
  }

  return response.json();
}

export async function fetchAgencySettings() {
  return requestJson(
    '/api/v1/settings',
    { method: 'GET' },
    'Failed to load agency settings.'
  );
}

export async function updateAgencySettingsApi(payload) {
  return requestJson(
    '/api/v1/settings',
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Failed to save agency settings.'
  );
}

export async function createSupportTicketApi(payload) {
  return requestJson(
    '/api/v1/support/tickets',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Failed to submit support ticket.'
  );
}
