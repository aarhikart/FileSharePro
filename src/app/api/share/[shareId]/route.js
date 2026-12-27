import { NextResponse } from 'next/server';
import { getFilesCollection } from '@/lib/mongodb';
import { isValidShareId } from '@/lib/fileConfig';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request, context) {
  try {
    const { shareId } = await context.params;
    if (!isValidShareId(shareId)) {
      return NextResponse.json({ error: 'Invalid share link.' }, { status: 400 });
    }

    const collection = await getFilesCollection();
    const doc = await collection.findOne({ shareId });

    if (!doc) {
      return NextResponse.json({ error: 'Shared file not found.' }, { status: 404 });
    }

    if (!doc.isShared) {
      return NextResponse.json(
        {
          error: 'Sharing is disabled for this file. Access denied.',
          isPrivate: true,
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      file: {
        shareId: doc.shareId,
        originalName: doc.originalName,
        extension: doc.extension,
        mimeType: doc.mimeType,
        category: doc.category,
        typeLabel: doc.typeLabel,
        previewType: doc.previewType,
        size: doc.size,
        permission: doc.permission === 'preview' ? 'preview' : 'download',
        downloadCount: doc.downloadCount || 0,
        uploadedAt: doc.uploadedAt instanceof Date ? doc.uploadedAt.toISOString() : doc.uploadedAt,
      },
    });
  } catch (error) {
    console.error('GET /api/share/[shareId] error:', error);
    return NextResponse.json({ error: 'Failed to load shared file.' }, { status: 500 });
  }
}
