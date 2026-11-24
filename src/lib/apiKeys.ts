import type { BasemapApiKeyProvider, BasemapApiKeys } from '../types';

const API_KEYS_STORAGE_KEY = 'route-video-studio.api-keys.v1';

const ALLOWED_PROVIDERS: BasemapApiKeyProvider[] = [
  'maptiler',
  'stadia',
  'mapbox',
  'thunderforest',
];

/** API key 只留在当前设备的 localStorage；应用没有任何后端上传通道。 */
export function loadStoredApiKeys(): BasemapApiKeys {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(API_KEYS_STORAGE_KEY) ?? '{}',
    );

    if (!parsed || typeof parsed !== 'object') {
      return {};
    }

    return Object.fromEntries(
      ALLOWED_PROVIDERS
        .filter((provider) => {
          const value = (parsed as Record<string, unknown>)[provider];

          return typeof value === 'string' && value.trim();
        })
        .map((provider) => [
          provider,
          ((parsed as Record<string, unknown>)[provider] as string).trim(),
        ]),
    ) as BasemapApiKeys;
  } catch {
    return {};
  }
}

export function storeApiKeys(apiKeys: BasemapApiKeys): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(API_KEYS_STORAGE_KEY, JSON.stringify(apiKeys));
}
