/** Public URLs must never contain credentials or send students to an unencrypted login. */
export function securePublicUrl(value: string | undefined, name: string, originOnly = false): string | undefined {
  if (!value?.trim()) return undefined;
  const url = new URL(value.trim());
  if (url.protocol !== 'https:' || url.username || url.password ||
      (originOnly && (url.pathname !== '/' || url.search || url.hash)))
    throw new Error(`${name} must be an HTTPS URL without credentials${originOnly ? ', a path or a query' : ''}.`);
  return originOnly ? url.origin : url.href;
}
