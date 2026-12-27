import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { getMaxFileSizeMB, getStorageQuotaMB } from '@/lib/fileConfig';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = await getDatabase();
    await db.command({ ping: 1 });
    return NextResponse.json({
      ok: true,
      database: 'connected',
      maxFileSizeMB: getMaxFileSizeMB(),
      storageQuotaMB: getStorageQuotaMB(),
    });
  } catch (error) {
    console.error('Health check failed:', error);
    return NextResponse.json(
      { ok: false, database: 'disconnected', error: 'Database connection failed.' },
      { status: 500 }
    );
  }
}
