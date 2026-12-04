const TOKEN_RE = /^[A-Za-z0-9_-]{6,40}$/;

export function scanToken(value) {
  const text = value.trim();
  if (TOKEN_RE.test(text)) return text;
  try {
    const url = new URL(text);
    const token = Array.from(url.searchParams.entries())
      .find(([key]) => key.toLowerCase() === 't')?.[1] || '';
    return TOKEN_RE.test(token) ? token : null;
  } catch {
    return null;
  }
}
