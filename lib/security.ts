export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && parsed.host === host;
  } catch {
    return false;
  }
}

export function bodyTooLarge(req: Request, maxBytes: number): boolean {
  const value = req.headers.get('content-length');
  if (!value) return false;
  const size = Number(value);
  return !Number.isFinite(size) || size < 0 || size > maxBytes;
}
