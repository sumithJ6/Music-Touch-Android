import { handleInbuiltApiRequest } from './services/inbuiltServer';
import { StorageService } from './services/storage';

declare global {
  interface Window {
    __nativeFetch?: typeof window.fetch;
    __fetchInterceptorInstalled?: boolean;
  }
}

export interface CustomEngineConfig {
  youtubeApiKey?: string;
  invidiousInstance?: string;
  customApiUrl?: string;
  aiProvider?: 'nvidia' | 'openai' | 'gemini' | 'groq' | 'openrouter' | 'custom';
  aiApiKey?: string;
  aiModel?: string;
  aiEndpoint?: string;
  audioQuality?: 'high' | 'normal' | 'data-saver';
  crossfadeSeconds?: number;
  crashLogs?: boolean;
}

const CUSTOM_CONFIG_KEY = 'musictouch_custom_engine_config';

export function getCustomConfig(): CustomEngineConfig {
  try {
    const raw = localStorage.getItem(CUSTOM_CONFIG_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {}
  return {
    aiProvider: 'nvidia',
    audioQuality: 'high',
    crossfadeSeconds: 3,
    crashLogs: false
  };
}

export function saveCustomConfig(config: CustomEngineConfig): void {
  try {
    localStorage.setItem(CUSTOM_CONFIG_KEY, JSON.stringify(config));
    StorageService.setByokConfig({
      youtubeApiKey: config.youtubeApiKey,
      invidiousUrl: config.invidiousInstance,
      customServerUrl: config.customApiUrl
    });
    if (config.aiApiKey && config.aiApiKey.trim()) {
      StorageService.setUserAiConfig({
        provider: config.aiProvider || 'nvidia',
        apiKey: config.aiApiKey.trim(),
        model: config.aiModel,
        customEndpoint: config.aiEndpoint
      });
    } else {
      StorageService.setUserAiConfig(null);
    }
  } catch {}
}

export function getApiUrl(path: string): string {
  const cfg = getCustomConfig();
  if (cfg.customApiUrl && cfg.customApiUrl.trim()) {
    const base = cfg.customApiUrl.trim().replace(/\/+$/, '');
    return `${base}${path.startsWith('/') ? path : `/${path}`}`;
  }
  return path.startsWith('/') ? path : `/${path}`;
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
        // Fall back to default server or autonomous engine
      }
    }

    try {
      const serverRes = await originalFetch(input, init);
      if (serverRes.ok && serverRes.headers.get('content-type')?.includes('application/json')) {
        return serverRes;
      }
    } catch {
      // Fall back to autonomous inbuiltServer engine if offline or static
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

  try {
    Object.defineProperty(window, 'fetch', {
      value: apiFetch,
      configurable: true,
      writable: true,
    });
    return;
  } catch {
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
