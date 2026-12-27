import { NextResponse } from 'next/server';
import { getNotesCollection } from '@/lib/mongodb';
import { isValidShareId } from '@/lib/fileConfig';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_NOTE_CHARS = 2000000;

function serializePublicNote(doc) {
  return {
    shareId: doc.shareId,
    title: doc.title || 'Untitled Note',
    content: doc.content || '',
    permission: doc.permission === 'edit' ? 'edit' : 'view',
    lastEditedBy: doc.lastEditedBy || 'Owner',
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt,
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : doc.updatedAt,
  };
}

export async function GET(_request, context) {
  try {
    const { shareId } = await context.params;
    if (!isValidShareId(shareId)) {
      return NextResponse.json({ error: 'Invalid note share link.' }, { status: 400 });
    }

    const collection = await getNotesCollection();
    const doc = await collection.findOne({ shareId });

    if (!doc) {
      return NextResponse.json({ error: 'Shared note not found.' }, { status: 404 });
    }

    if (!doc.isShared) {
      return NextResponse.json(
        { error: 'Sharing is disabled for this note. Access denied.', isPrivate: true },
        { status: 403 }
      );
    }

    return NextResponse.json({ note: serializePublicNote(doc) });
  } catch (error) {
    console.error('GET /api/notes/share/[shareId] error:', error);
    return NextResponse.json({ error: 'Failed to load shared note.' }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  try {
    const { shareId } = await context.params;
    if (!isValidShareId(shareId)) {
      return NextResponse.json({ error: 'Invalid note share link.' }, { status: 400 });
    }

    const collection = await getNotesCollection();
    const existing = await collection.findOne({ shareId });

    if (!existing) {
      return NextResponse.json({ error: 'Shared note not found.' }, { status: 404 });
    }

    if (!existing.isShared) {
      return NextResponse.json(
        { error: 'Sharing is disabled for this note. Access denied.', isPrivate: true },
        { status: 403 }
      );
    }

    if (existing.permission !== 'edit') {
      return NextResponse.json(
        { error: 'This note is View Only. Editing is disabled by the owner.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const updates = {
      updatedAt: new Date(),
      lastEditedBy: String(body.editorName || 'Shared Visitor').trim().slice(0, 60) || 'Shared Visitor',
    };

    if (typeof body.title === 'string') {
      updates.title = body.title.trim().slice(0, 160) || 'Untitled Note';
    }

    if (typeof body.content === 'string') {
      if (body.content.length > MAX_NOTE_CHARS) {
        return NextResponse.json(
          { error: 'Note exceeds maximum length (2,000,000 characters).' },
          { status: 413 }
        );
      }
      updates.content = body.content;
    }

    const updatedDoc = await collection.findOneAndUpdate(
      { shareId, isShared: true, permission: 'edit' },
      { $set: updates },
      { returnDocument: 'after' }
    );

    if (!updatedDoc) {
      return NextResponse.json(
        { error: 'Unable to save — permissions may have changed.' },
        { status: 403 }
      );
    }

    return NextResponse.json({ ok: true, note: serializePublicNote(updatedDoc) });
  } catch (error) {
    console.error('PATCH /api/notes/share/[shareId] error:', error);
    return NextResponse.json({ error: 'Failed to save changes.' }, { status: 500 });
  }
}
