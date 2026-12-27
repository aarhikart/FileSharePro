import { NextResponse } from 'next/server';
import { getFilesCollection } from '@/lib/mongodb';
import { isValidFileId } from '@/lib/fileConfig';
import { createGridFSFileResponse } from '@/lib/streamFile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, context) {
  try {
    const { fileId } = await context.params;
    if (!isValidFileId(fileId)) {
      return NextResponse.json({ error: 'Invalid file ID.' }, { status: 400 });
    }

    const collection = await getFilesCollection();
    const doc = await collection.findOne({ fileId });
    if (!doc) {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const inline = searchParams.get('mode') === 'inline';

    return createGridFSFileResponse({ request, doc, inline });
  } catch (error) {
    console.error('GET /api/files/[fileId]/download error:', error);
    return NextResponse.json({ error: 'Failed to download file.' }, { status: 500 });
  }
}
