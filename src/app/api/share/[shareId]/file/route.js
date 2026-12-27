import { NextResponse } from 'next/server';
import { getFilesCollection } from '@/lib/mongodb';
import { isValidShareId } from '@/lib/fileConfig';
import { createGridFSFileResponse } from '@/lib/streamFile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, context) {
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
        { error: 'Sharing is disabled for this file. Access denied.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const wantsPreview = searchParams.get('preview') === '1';
    const wantsDownload = searchParams.get('download') === '1' || !wantsPreview;

    if (wantsDownload && doc.permission === 'preview') {
      return NextResponse.json(
        { error: 'Direct download is disabled by the file owner (Preview Only).' },
        { status: 403 }
      );
    }

    if (wantsDownload) {
      await collection.updateOne({ _id: doc._id }, { $inc: { downloadCount: 1 } });
    }

    return createGridFSFileResponse({
      request,
      doc,
      inline: wantsPreview,
    });
  } catch (error) {
    console.error('GET /api/share/[shareId]/file error:', error);
    return NextResponse.json({ error: 'Failed to serve shared file.' }, { status: 500 });
  }
}
