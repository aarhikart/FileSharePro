import { NextResponse } from 'next/server';
import { getUsersCollection } from '@/lib/mongodb';
import { attachSessionCookie, verifyPassword } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const users = await getUsersCollection();
    const userDoc = await users.findOne({ email });

    if (!userDoc || !verifyPassword(password, userDoc.passwordHash)) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const publicUser = {
      userId: userDoc.userId,
      name: userDoc.name,
      email: userDoc.email,
    };

    const response = NextResponse.json({ ok: true, user: publicUser });
    return attachSessionCookie(response, publicUser, request);
  } catch (error) {
    console.error('POST /api/auth/login error:', error);
    return NextResponse.json({ error: 'Sign in failed.' }, { status: 500 });
  }
}
