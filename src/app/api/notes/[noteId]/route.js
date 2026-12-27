import { NextResponse } from 'next/server';
import { getNotesCollection } from '@/lib/mongodb';
import { getSessionUser } from '@/lib/auth';
import { generateShareId, isValidFileId } from '@/lib/fileConfig';
import { serializeNoteDoc } from '@/lib/formatters';
import { getRequestOrigin } from '@/lib/requestOrigin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_NOTE_CHARS = 2000000;

export async function GET(request, context) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { noteId } = await context.params;
    if (!isValidFileId(noteId)) {
      return NextResponse.json({ error: 'Invalid note ID.' }, { status: 400 });
    }

    const collection = await getNotesCollection();
    const doc = await collection.findOne({ noteId, ownerId: user.userId });
    if (!doc) {
      return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
    }

    return NextResponse.json({
      note: serializeNoteDoc(doc, getRequestOrigin(request)),
    });
  } catch (error) {
    console.error('GET /api/notes/[noteId] error:', error);
    return NextResponse.json({ error: 'Failed to retrieve note.' }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { noteId } = await context.params;
    if (!isValidFileId(noteId)) {
      return NextResponse.json({ error: 'Invalid note ID.' }, { status: 400 });
    }

    const body = await request.json();
    const updates = {};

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
      updates.lastEditedBy = user.name || 'Owner';
    }

    if (typeof body.isShared === 'boolean') {
      updates.isShared = body.isShared;
    }

    if (body.permission === 'edit' || body.permission === 'view') {
      updates.permission = body.permission;
    }

    if (body.regenerateShareLink === true) {
      updates.shareId = generateShareId();
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No valid update fields supplied.' }, { status: 400 });
    }

    updates.updatedAt = new Date();

    const collection = await getNotesCollection();
    const updatedDoc = await collection.findOneAndUpdate(
      { noteId, ownerId: user.userId },
      { $set: updates },
      { returnDocument: 'after' }
    );

    if (!updatedDoc) {
      return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      note: serializeNoteDoc(updatedDoc, getRequestOrigin(request)),
    });
  } catch (error) {
    console.error('PATCH /api/notes/[noteId] error:', error);
    return NextResponse.json({ error: 'Failed to update note.' }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { noteId } = await context.params;
    if (!isValidFileId(noteId)) {
      return NextResponse.json({ error: 'Invalid note ID.' }, { status: 400 });
    }

    const collection = await getNotesCollection();
    const res = await collection.deleteOne({ noteId, ownerId: user.userId });
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, deletedNoteId: noteId });
  } catch (error) {
    console.error('DELETE /api/notes/[noteId] error:', error);
    return NextResponse.json({ error: 'Failed to delete note.' }, { status: 500 });
  }
}
