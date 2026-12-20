/**
 * The socket URL: EXPO_PUBLIC_WS_URL when set, else derived from the API URL
 * (`http://host/v1` → `ws://host/v1/ws`, `https` → `wss`). Empty when neither is known.
 */
export function resolveWsUrl(wsUrl: string, apiUrl: string): string {
  if (wsUrl) return wsUrl;
  if (!/^https?:\/\//.test(apiUrl)) return '';
  return `${apiUrl.replace(/^http/, 'ws').replace(/\/+$/, '')}/ws`;
}
