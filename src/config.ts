import { handleInbuiltApiRequest } from './services/inbuiltServer';
import { StorageService } from './services/storage';

declare global {
  interface Window {
    __nativeFetch?: typeof window.fetch;
    __fetchInterceptorInstalled?: boolean;
  }
}

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const originalFetch =
    typeof window !== 'undefined' && window.__nativeFetch
      ? window.__nativeFetch
      : typeof window !== 'undefined'
      ? window.fetch.bind(window)
      : fetch;

  const headers = new Headers(init?.headers || {});
  if (headers.get('x-bypass-interceptor') === '1') {
    headers.delete('x-bypass-interceptor');
    return originalFetch(input, { ...init, headers });
  }

  let urlString = '';
  if (typeof input === 'string') {
    urlString = input;
  } else if (input instanceof URL) {
    urlString = input.toString();
  } else if (input instanceof Request) {
    urlString = input.url;
  }

  const isInternalApi =
    urlString.startsWith('/api/') ||
    urlString === '/api' ||
    (typeof window !== 'undefined' && urlString.startsWith(window.location.origin + '/api/'));

  if (isInternalApi) {
    const byok = StorageService.getByokConfigSync();
    // If user explicitly configured a custom external server URL in BYOK settings, try it first
    if (byok.customServerUrl && byok.customServerUrl.trim()) {
      try {
        const base = byok.customServerUrl.trim().replace(/\/+$/, '');
        const relPath = urlString.startsWith('http')
          ? new URL(urlString).pathname + new URL(urlString).search
          : urlString;
        const res = await originalFetch(`${base}${relPath}`, init);
        if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
          return res;
        }
      } catch {
        // Fall back to autonomous inbuiltServer engine
      }
    }

    return handleInbuiltApiRequest(urlString, init);
  }

  return originalFetch(input, init);
}

export function installAutonomousFetchInterceptor(): void {
  if (typeof window === 'undefined' || window.__fetchInterceptorInstalled) return;

  const originalFetch = window.fetch.bind(window);
  try {
    window.__nativeFetch = originalFetch;
    window.__fetchInterceptorInstalled = true;
  } catch {
    // Ignore if window properties are restricted
  }

  // Safely redefine window.fetch using Object.defineProperty because in some iframe/host
  // environments window.fetch is defined with a getter-only descriptor (no setter).
  try {
    Object.defineProperty(window, 'fetch', {
      value: apiFetch,
      configurable: true,
      writable: true,
    });
    return;
  } catch {
    // Fallback: try redefining on Window.prototype if own property is non-configurable
    try {
      if (typeof Window !== 'undefined' && Window.prototype) {
        Object.defineProperty(Window.prototype, 'fetch', {
          value: apiFetch,
          configurable: true,
          writable: true,
        });
      }
    } catch {
      // Host environment locked fetch; apiFetch remains available
    }
  }
}

installAutonomousFetchInterceptor();
