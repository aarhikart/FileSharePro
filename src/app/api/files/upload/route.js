import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { NextResponse } from 'next/server';
import { getFilesCollection, getGridFSBucket } from '@/lib/mongodb';
import { getSessionUser } from '@/lib/auth';
import {
  generateFileId,
  generateShareId,
  getStorageQuotaBytes,
  getStorageQuotaMB,
  validateUploadFile,
} from '@/lib/fileConfig';
import { serializeFileDoc } from '@/lib/formatters';
import { getRequestOrigin } from '@/lib/requestOrigin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const formData = await request.formData();
    const multiFiles = formData
      .getAll('files')
      .filter((item) => item && typeof item.arrayBuffer === 'function');
    const singleFile = formData.get('file');

    const incomingFiles = [...multiFiles];
    if (singleFile && typeof singleFile.arrayBuffer === 'function') {
      incomingFiles.push(singleFile);
    }

    if (incomingFiles.length === 0) {
      return NextResponse.json(
        { error: 'No valid files provided in upload request.' },
        { status: 400 }
      );
    }

    const isSharedRaw = formData.get('isShared');
    const isShared = isSharedRaw === null ? true : String(isSharedRaw) !== 'false';
    const permissionRaw = String(formData.get('permission') || 'download');
    const permission = permissionRaw === 'preview' ? 'preview' : 'download';

    const collection = await getFilesCollection();
    const bucket = await getGridFSBucket();
    const quotaBytes = getStorageQuotaBytes();

    const usageAgg = await collection
      .aggregate([
        { $match: { ownerId: user.userId } },
        { $group: { _id: null, totalBytes: { $sum: '$size' } } },
      ])
      .toArray();
    let usedBytes = usageAgg[0]?.totalBytes || 0;

    const origin = getRequestOrigin(request);
    const uploadedDocs = [];

    for (const file of incomingFiles) {
      const headerBuffer = await file.slice(0, 16).arrayBuffer();
      const validation = validateUploadFile(file, headerBuffer);
      if (!validation.ok) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      if (usedBytes + file.size > quotaBytes) {
        return NextResponse.json(
          {
            error: `Storage quota exceeded (${getStorageQuotaMB()} MB limit). Delete unused files or increase STORAGE_QUOTA_MB.`,
          },
          { status: 413 }
        );
      }

      const fileId = generateFileId();
      const shareId = generateShareId();

      const uploadStream = bucket.openUploadStream(validation.sanitizedName, {
        contentType: validation.mimeType,
        metadata: {
          ownerId: user.userId,
          fileId,
          shareId,
          extension: validation.ext,
        },
      });

      const nodeReadable = Readable.fromWeb(file.stream());
      await pipeline(nodeReadable, uploadStream);

      const metadataDoc = {
        ownerId: user.userId,
        fileId,
        shareId,
        gridfsId: uploadStream.id,
        originalName: validation.sanitizedName,
        extension: validation.ext,
        mimeType: validation.mimeType,
        category: validation.category,
        typeLabel: validation.typeLabel,
        previewType: validation.previewType,
        size: file.size,
        isShared,
        permission,
        downloadCount: 0,
        uploadedAt: new Date(),
      };

      try {
        await collection.insertOne(metadataDoc);
      } catch (dbErr) {
        await bucket.delete(uploadStream.id).catch(() => {});
        throw dbErr;
      }

      usedBytes += file.size;
      uploadedDocs.push(serializeFileDoc(metadataDoc, origin));
    }

    return NextResponse.json(
      {
        ok: true,
        file: uploadedDocs[0],
        files: uploadedDocs,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/files/upload error:', error);
    return NextResponse.json(
      { error: error?.message || 'File upload failed.' },
      { status: 500 }
    );
  }
}
