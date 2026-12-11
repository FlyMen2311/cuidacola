/** URL as it may be logged: one-time tokens travel in the query and, for resets, in the path. */
export function safeLogUrl(url = ''): string {
  const path = url.split('?')[0] ?? '';
  return path.replace(/(\/reset-password\/)[^/]+/, '$1[redacted]');
}
