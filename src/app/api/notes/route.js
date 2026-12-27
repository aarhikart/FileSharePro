import { NextResponse } from 'next/server';
import { getNotesCollection } from '@/lib/mongodb';
import { getSessionUser } from '@/lib/auth';
import { generateFileId, generateShareId } from '@/lib/fileConfig';
import { serializeNoteDoc } from '@/lib/formatters';
import { getRequestOrigin } from '@/lib/requestOrigin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_NOTE_CHARS = 2000000;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();

    const collection = await getNotesCollection();
    const query = { ownerId: user.userId };

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ title: pattern }, { content: pattern }];
    }

    const origin = getRequestOrigin(request);
    const docs = await collection.find(query).sort({ updatedAt: -1 }).toArray();

    return NextResponse.json({
      notes: docs.map((doc) => serializeNoteDoc(doc, origin)),
    });
  } catch (error) {
    console.error('GET /api/notes error:', error);
    return NextResponse.json({ error: 'Failed to load notes.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body.title || 'Untitled Note').trim().slice(0, 160) || 'Untitled Note';
    const content = typeof body.content === 'string' ? body.content : '';

    if (!content.trim()) {
      return NextResponse.json(
        { error: 'Please paste or type some content into your notepad before saving.' },
        { status: 400 }
      );
    }

    if (content.length > MAX_NOTE_CHARS) {
      return NextResponse.json(
        { error: 'Note exceeds maximum length (2,000,000 characters).' },
        { status: 413 }
      );
    }

    const isShared = typeof body.isShared === 'boolean' ? body.isShared : true;
    const permission = body.permission === 'view' ? 'view' : 'edit';
    const now = new Date();

    const noteDoc = {
      ownerId: user.userId,
      noteId: generateFileId(),
      shareId: generateShareId(),
      title,
      content,
      isShared,
      permission,
      lastEditedBy: user.name || 'Owner',
      createdAt: now,
      updatedAt: now,
    };

    const collection = await getNotesCollection();
    await collection.insertOne(noteDoc);

    return NextResponse.json(
      { ok: true, note: serializeNoteDoc(noteDoc, getRequestOrigin(request)) },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/notes error:', error);
    return NextResponse.json({ error: 'Failed to create live note.' }, { status: 500 });
  }
}
