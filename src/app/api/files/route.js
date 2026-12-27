import { NextResponse } from 'next/server';
import { getFilesCollection } from '@/lib/mongodb';
import { getSessionUser } from '@/lib/auth';
import { getMaxFileSizeBytes, getStorageQuotaBytes } from '@/lib/fileConfig';
import { serializeFileDoc } from '@/lib/formatters';
import { getRequestOrigin } from '@/lib/requestOrigin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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
    const category = (searchParams.get('category') || 'All').trim();
    const sharedFilter = (searchParams.get('shared') || 'all').trim();

    const collection = await getFilesCollection();
    const query = { ownerId: user.userId };

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ originalName: pattern }, { extension: pattern }, { typeLabel: pattern }];
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (sharedFilter === 'shared') {
      query.isShared = true;
    } else if (sharedFilter === 'private') {
      query.isShared = false;
    }

    const origin = getRequestOrigin(request);

    const [docs, statsAgg, categoryAgg] = await Promise.all([
      collection.find(query).sort({ uploadedAt: -1 }).toArray(),
      collection
        .aggregate([
          { $match: { ownerId: user.userId } },
          {
            $group: {
              _id: null,
              totalFiles: { $sum: 1 },
              totalBytes: { $sum: '$size' },
              sharedFiles: {
                $sum: { $cond: [{ $eq: ['$isShared', true] }, 1, 0] },
              },
              totalDownloads: { $sum: { $ifNull: ['$downloadCount', 0] } },
            },
          },
        ])
        .toArray(),
      collection
        .aggregate([
          { $match: { ownerId: user.userId } },
          {
            $group: {
              _id: '$category',
              count: { $sum: 1 },
              bytes: { $sum: '$size' },
            },
          },
          { $sort: { bytes: -1 } },
        ])
        .toArray(),
    ]);

    const summary = statsAgg[0] || {
      totalFiles: 0,
      totalBytes: 0,
      sharedFiles: 0,
      totalDownloads: 0,
    };

    const files = docs.map((doc) => serializeFileDoc(doc, origin));

    return NextResponse.json({
      files,
      stats: {
        totalFiles: summary.totalFiles,
        sharedFiles: summary.sharedFiles,
        privateFiles: summary.totalFiles - summary.sharedFiles,
        totalBytes: summary.totalBytes,
        totalDownloads: summary.totalDownloads,
        quotaBytes: getStorageQuotaBytes(),
        maxFileSizeBytes: getMaxFileSizeBytes(),
        byCategory: categoryAgg.map((item) => ({
          category: item._id || 'Other',
          count: item.count,
          bytes: item.bytes,
        })),
      },
    });
  } catch (error) {
    console.error('GET /api/files error:', error);
    return NextResponse.json(
      { error: 'Failed to load files from MongoDB Atlas.' },
      { status: 500 }
    );
  }
}
