export function redactSecret(text: string, secret: string): string {
  if (secret.length === 0 || !text.includes(secret)) {
    return text;
  }
  return text.split(secret).join("[redacted]");
}

export function readBearer(authorization: string | undefined): string | null {
  if (authorization === undefined) {
    return null;
  }
  const match = /^Bearer ([^\s]{8,4096})$/.exec(authorization);
  return match?.[1] ?? null;
}
