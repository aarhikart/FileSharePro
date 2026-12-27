'use client';

import { formatBytes, getCategoryBadgeClasses } from '@/lib/formatters';

export default function StorageUsageSection({ stats }) {
  const totalBytes = stats?.totalBytes || 0;
  const quotaBytes = stats?.quotaBytes || 512 * 1024 * 1024;
  const remainingBytes = Math.max(0, quotaBytes - totalBytes);
  const percent = Math.min(100, Math.round((totalBytes / quotaBytes) * 1000) / 10);
  const categories = stats?.byCategory || [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">MongoDB Atlas Storage Usage</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Actual file bytes stored in MongoDB Atlas GridFS chunks (`uploads.chunks`)
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-2xl font-bold text-slate-900">{formatBytes(totalBytes)}</p>
            <p className="text-xs text-slate-500">of {formatBytes(quotaBytes)} configured quota</p>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
            <span>{percent}% used</span>
            <span>{formatBytes(remainingBytes)} available</span>
          </div>
          <div className="h-3.5 w-full rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                percent > 85 ? 'bg-rose-500' : percent > 65 ? 'bg-amber-500' : 'bg-indigo-600'
              }`}
              style={{ width: `${Math.max(percent, totalBytes > 0 ? 2 : 0)}%` }}
            />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs font-medium text-slate-500">Total Stored Files</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{stats?.totalFiles || 0}</p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs font-medium text-slate-500">Publicly Shared</p>
            <p className="text-xl font-bold text-emerald-700 mt-1">{stats?.sharedFiles || 0}</p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-xs font-medium text-slate-500">Private (Locked)</p>
            <p className="text-xl font-bold text-slate-700 mt-1">{stats?.privateFiles || 0}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-4">Storage Breakdown by File Type</h3>
        {categories.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No files uploaded yet. Upload files to see your category storage breakdown.
          </p>
        ) : (
          <div className="space-y-4">
            {categories.map((cat) => {
              const sharePct = totalBytes > 0 ? Math.round((cat.bytes / totalBytes) * 100) : 0;
              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${getCategoryBadgeClasses(
                          cat.category
                        )}`}
                      >
                        {cat.category}
                      </span>
                      <span className="text-xs text-slate-500">
                        {cat.count} {cat.count === 1 ? 'file' : 'files'}
                      </span>
                    </div>
                    <span className="font-medium text-slate-800">
                      {formatBytes(cat.bytes)} ({sharePct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full"
                      style={{ width: `${Math.max(sharePct, 2)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
