import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';
import { getFilesCollection, getGridFSBucket } from '@/lib/mongodb';
import { getSessionUser } from '@/lib/auth';
import { generateShareId, isValidFileId } from '@/lib/fileConfig';
import { serializeFileDoc } from '@/lib/formatters';
import { getRequestOrigin } from '@/lib/requestOrigin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, context) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { fileId } = await context.params;
    if (!isValidFileId(fileId)) {
      return NextResponse.json({ error: 'Invalid file ID.' }, { status: 400 });
    }

    const collection = await getFilesCollection();
    const doc = await collection.findOne({ fileId, ownerId: user.userId });
    if (!doc) {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }

    return NextResponse.json({
      file: serializeFileDoc(doc, getRequestOrigin(request)),
    });
  } catch (error) {
    console.error('GET /api/files/[fileId] error:', error);
    return NextResponse.json({ error: 'Failed to retrieve file details.' }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { fileId } = await context.params;
    if (!isValidFileId(fileId)) {
      return NextResponse.json({ error: 'Invalid file ID.' }, { status: 400 });
    }

    const body = await request.json();
    const updates = {};

    if (typeof body.isShared === 'boolean') {
      updates.isShared = body.isShared;
    }

    if (body.permission === 'download' || body.permission === 'preview') {
      updates.permission = body.permission;
    }

    if (body.regenerateShareLink === true) {
      updates.shareId = generateShareId();
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No valid update fields supplied.' }, { status: 400 });
    }

    const collection = await getFilesCollection();
    const updatedDoc = await collection.findOneAndUpdate(
      { fileId, ownerId: user.userId },
      { $set: updates },
      { returnDocument: 'after' }
    );

    if (!updatedDoc) {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      file: serializeFileDoc(updatedDoc, getRequestOrigin(request)),
    });
  } catch (error) {
    console.error('PATCH /api/files/[fileId] error:', error);
    return NextResponse.json({ error: 'Failed to update sharing settings.' }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { fileId } = await context.params;
    if (!isValidFileId(fileId)) {
      return NextResponse.json({ error: 'Invalid file ID.' }, { status: 400 });
    }

    const collection = await getFilesCollection();
    const doc = await collection.findOne({ fileId, ownerId: user.userId });
    if (!doc) {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }

    const bucket = await getGridFSBucket();
    if (doc.gridfsId) {
      const gridfsObjectId =
        doc.gridfsId instanceof ObjectId ? doc.gridfsId : new ObjectId(String(doc.gridfsId));
      try {
        await bucket.delete(gridfsObjectId);
      } catch (err) {
        if (!String(err?.message || '').includes('File not found')) {
          throw err;
        }
      }
    }

    await collection.deleteOne({ fileId, ownerId: user.userId });
    return NextResponse.json({ ok: true, deletedFileId: fileId });
  } catch (error) {
    console.error('DELETE /api/files/[fileId] error:', error);
    return NextResponse.json({ error: 'Failed to delete file.' }, { status: 500 });
  }
}
