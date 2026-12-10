import { API_BASE_URL } from './api';

export class ManifestApiError extends Error {
  constructor(message, status = 0, type = 'CLIENT_ERROR') {
    super(message);
    this.name = 'ManifestApiError';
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
    throw new ManifestApiError(
      'Unable to connect to the ParcelTrack server. Please verify the backend service is running.',
      0,
      'NETWORK_ERROR'
    );
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = extractDetail(errorData.detail, fallbackError);
    const type =
      response.status === 404
        ? 'NOT_FOUND'
        : response.status === 400 || response.status === 422
        ? 'VALIDATION_ERROR'
        : response.status >= 500
        ? 'SERVER_ERROR'
        : 'CLIENT_ERROR';
    throw new ManifestApiError(message, response.status, type);
  }

  return response.json();
}

export async function listManifests() {
  return requestJson(
    '/api/v1/manifests',
    { method: 'GET' },
    'Unable to load trip manifests.'
  );
}

export async function createManifest(payload) {
  return requestJson(
    '/api/v1/manifests',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    'Unable to create trip manifest.'
  );
}

export async function dispatchManifest(manifestId) {
  return requestJson(
    `/api/v1/manifests/${encodeURIComponent(manifestId)}/dispatch`,
    { method: 'POST' },
    'Unable to dispatch bus manifest.'
  );
}

export async function arriveManifest(manifestId) {
  return requestJson(
    `/api/v1/manifests/${encodeURIComponent(manifestId)}/arrive`,
    { method: 'POST' },
    'Unable to confirm bus arrival.'
  );
}
