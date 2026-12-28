function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return decodeURIComponent(parts.pop().split(';').shift());
  }
  return null;
}

let csrfPromise = null;

export async function ensureCsrfToken() {
  const existing = getCookie('csrftoken');
  if (existing) return existing;

  if (!csrfPromise) {
    csrfPromise = fetch('/api/auth/csrf/', {
      credentials: 'include',
    })
      .then((res) => res.json())
      .then((data) => data.csrfToken || getCookie('csrftoken'))
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.headers || {}) };

  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (method !== 'GET' && method !== 'HEAD') {
    const token = getCookie('csrftoken') || (await ensureCsrfToken());
    if (token) {
      headers['X-CSRFToken'] = token;
    }
  }

  const response = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: 'include',
    body:
      options.body !== undefined && typeof options.body !== 'string'
        ? JSON.stringify(options.body)
        : options.body,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
