import { createHmac, timingSafeEqual } from 'node:crypto';

function base64UrlEncode(value) {
  return Buffer.from(typeof value === 'string' ? value : JSON.stringify(value))
    .toString('base64url');
}

function base64UrlDecodeJson(value) {
  return JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
}

function sign(input, secret) {
  return createHmac('sha256', secret).update(input).digest('base64url');
}

export function signAdminJwt({ secret, issuer, audience, subject, expiresInSeconds = 8 * 60 * 60, now = Math.floor(Date.now() / 1000) }) {
  if (!secret || secret.length < 32) throw new Error('JWT secret must be at least 32 characters');
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: subject,
    nameid: subject,
    role: 'SUPER_ADMIN',
    iss: issuer,
    aud: audience,
    iat: now,
    exp: now + expiresInSeconds,
  };
  const unsigned = `${base64UrlEncode(header)}.${base64UrlEncode(payload)}`;
  return `${unsigned}.${sign(unsigned, secret)}`;
}

export function verifyHs256JwtPayload(token, secret) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid JWT');
  const [header64, payload64, signature] = parts;
  const header = base64UrlDecodeJson(header64);
  if (header.alg !== 'HS256') throw new Error('Unsupported JWT alg');
  const expected = sign(`${header64}.${payload64}`, secret);
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
    throw new Error('Invalid JWT signature');
  }
  return base64UrlDecodeJson(payload64);
}
