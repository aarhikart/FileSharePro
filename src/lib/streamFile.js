import { ObjectId } from 'mongodb';
import { getGridFSBucket } from './mongodb';
import { buildContentDisposition } from './fileConfig';

function nodeStreamToWebStream(nodeStream) {
  return new ReadableStream({
    start(controller) {
      nodeStream.on('data', (chunk) => {
        controller.enqueue(new Uint8Array(chunk));
      });
      nodeStream.on('end', () => {
        controller.close();
      });
      nodeStream.on('error', (err) => {
        controller.error(err);
      });
    },
    cancel() {
      nodeStream.destroy();
    },
  });
}

export async function createGridFSFileResponse({ request, doc, inline = false }) {
  const bucket = await getGridFSBucket();
  const gridfsObjectId =
    doc.gridfsId instanceof ObjectId ? doc.gridfsId : new ObjectId(String(doc.gridfsId));

  const files = await bucket.find({ _id: gridfsObjectId }).limit(1).toArray();
  if (!files || files.length === 0) {
    return new Response(JSON.stringify({ error: 'Stored file data not found.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const totalSize = files[0].length;
  const canInline =
    inline && ['pdf', 'image', 'text', 'audio', 'video'].includes(doc.previewType);
  const dispositionType = canInline ? 'inline' : 'attachment';
  const contentType =
    doc.previewType === 'text' && canInline
      ? 'text/plain; charset=utf-8'
      : doc.mimeType || 'application/octet-stream';

  const baseHeaders = {
    'Content-Type': contentType,
    'Content-Disposition': buildContentDisposition(dispositionType, doc.originalName),
    'X-Content-Type-Options': 'nosniff',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, no-store, max-age=0',
  };

  const rangeHeader = request.headers.get('range');
  if (rangeHeader && totalSize > 0) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;

      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
        return new Response(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${totalSize}` },
        });
      }

      // GridFSBucket.openDownloadStream uses exclusive `end`
      const downloadStream = bucket.openDownloadStream(gridfsObjectId, {
        start,
        end: end + 1,
      });

      return new Response(nodeStreamToWebStream(downloadStream), {
        status: 206,
        headers: {
          ...baseHeaders,
          'Content-Range': `bytes ${start}-${end}/${totalSize}`,
          'Content-Length': String(end - start + 1),
        },
      });
    }
  }

  const downloadStream = bucket.openDownloadStream(gridfsObjectId);
  return new Response(nodeStreamToWebStream(downloadStream), {
    status: 200,
    headers: {
      ...baseHeaders,
      'Content-Length': String(totalSize),
    },
  });
}
