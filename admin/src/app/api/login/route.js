import { NextResponse } from 'next/server';
import { signAdminJwt } from '../../../lib/jwt.js';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const user = process.env.ADMIN_USER || 'admin@example.com';
  const password = process.env.ADMIN_PASSWORD || 'admin123';

  if (body.email !== user || body.password !== password) {
    return NextResponse.json({ error: 'Credenciales invalidas' }, { status: 401 });
  }

  const token = signAdminJwt({
    secret: process.env.JWT_SECRET || 'DevelopmentSecretKeyThatIsAtLeast256BitsLong_1234567890123456789012345678901234567890',
    issuer: process.env.JWT_ISSUER || 'ChatbotSuite',
    audience: process.env.JWT_AUDIENCE || 'ChatbotSuiteUsers',
    subject: user,
  });

  return NextResponse.json({ token, user });
}
