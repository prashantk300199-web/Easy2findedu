function endpoint(value?: string) {
  const url = new URL(value?.trim() || 'https://api.easytofindedu.com/api/v1');
  if (
    (url.protocol !== 'https:' &&
      !(
        import.meta.env.DEV &&
        ['localhost', '127.0.0.1'].includes(url.hostname) &&
        url.protocol === 'http:'
      )) ||
    url.username ||
    url.password ||
    !/\/api\/v1\/?$/.test(url.pathname) ||
    url.search ||
    url.hash
  )
    throw new Error('Expected a secure API base ending in /api/v1');
  return url.href.replace(/\/$/, '');
}
export const serviceBase = endpoint(import.meta.env.VITE_API_BASE_URL);
export const guidanceBase =
  import.meta.env.DEV && import.meta.env.VITE_PREVIEW_GUIDANCE
    ? endpoint(import.meta.env.VITE_PREVIEW_GUIDANCE)
    : serviceBase;
