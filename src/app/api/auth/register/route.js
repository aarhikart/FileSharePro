import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getUsersCollection } from '@/lib/mongodb';
import { attachSessionCookie, hashPassword } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (name.length < 2 || name.length > 80) {
      return NextResponse.json(
        { error: 'Please enter a valid name (2–80 characters).' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: 'Password must be between 6 and 128 characters.' },
        { status: 400 }
      );
    }

    const users = await getUsersCollection();
    const existing = await users.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const userDoc = {
      userId: crypto.randomUUID(),
      name,
      email,
      passwordHash: hashPassword(password),
      createdAt: new Date(),
    };

    await users.insertOne(userDoc);

    const publicUser = {
      userId: userDoc.userId,
      name: userDoc.name,
      email: userDoc.email,
    };

    const response = NextResponse.json({ ok: true, user: publicUser }, { status: 201 });
    return attachSessionCookie(response, publicUser, request);
  } catch (error) {
    console.error('POST /api/auth/register error:', error);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
