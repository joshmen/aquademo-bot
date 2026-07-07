import test from 'node:test';
import assert from 'node:assert/strict';

import { signAdminJwt, verifyHs256JwtPayload } from '../src/lib/jwt.js';

test('signAdminJwt emits a SUPER_ADMIN JWT with configured issuer and audience', () => {
  const token = signAdminJwt({
    secret: 'DevelopmentSecretKeyThatIsAtLeast256BitsLong_1234567890123456789012345678901234567890',
    issuer: 'ChatbotSuite',
    audience: 'ChatbotSuiteUsers',
    subject: 'agent@example.com',
    expiresInSeconds: 60,
    now: 1_700_000_000,
  });

  const payload = verifyHs256JwtPayload(token, 'DevelopmentSecretKeyThatIsAtLeast256BitsLong_1234567890123456789012345678901234567890');

  assert.equal(payload.sub, 'agent@example.com');
  assert.equal(payload.role, 'SUPER_ADMIN');
  assert.equal(payload.iss, 'ChatbotSuite');
  assert.equal(payload.aud, 'ChatbotSuiteUsers');
  assert.equal(payload.exp, 1_700_000_060);
});
