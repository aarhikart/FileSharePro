'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatBytes, formatDate, getCategoryBadgeClasses } from '@/lib/formatters';
import { FileCategoryIcon } from './FileIcon';
import FilePreviewContent from './FilePreviewContent';

export default function SharePageClient({ shareId }) {
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [errorState, setErrorState] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadSharedFile() {
      setLoading(true);
      setErrorState(null);
      try {
        const res = await fetch(`/api/share/${encodeURIComponent(shareId)}`, {
          cache: 'no-store',
        });
        const data = await res.json();

        if (!res.ok) {
          if (!cancelled) {
            setErrorState({
              status: res.status,
              isPrivate: Boolean(data.isPrivate),
              message: data.error || 'Unable to access shared file.',
            });
          }
          return;
        }

        if (!cancelled) {
          setFile(data.file);
        }
      } catch {
        if (!cancelled) {
          setErrorState({
            status: 500,
            isPrivate: false,
            message: 'Network error while loading shared file.',
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSharedFile();
    return () => {
      cancelled = true;
    };
  }, [shareId]);

  const previewUrl = `/api/share/${encodeURIComponent(shareId)}/file?preview=1`;
  const downloadUrl = `/api/share/${encodeURIComponent(shareId)}/file?download=1`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7.5 7.5h-.75A2.25 2.25 0 004.5 9.75v7.5a2.25 2.25 0 002.25 2.25h7.5a2.25 2.25 0 002.25-2.25v-7.5a2.25 2.25 0 00-2.25-2.25h-.75m0-3l-3-3m0 0l-3 3m3-3v11.25"
                />
              </svg>
            </div>
            <span className="font-bold text-slate-900">FileShare Pro</span>
          </Link>
          <span className="text-xs font-medium text-slate-500">Shared File Viewer</span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center text-sm text-slate-500">
            Verifying share link and loading file...
          </div>
        ) : errorState ? (
          <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
            <div
              className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-4 ${
                errorState.isPrivate
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              {errorState.isPrivate ? (
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                  />
                </svg>
              ) : (
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                  />
                </svg>
              )}
            </div>
            <h1 className="text-lg font-bold text-slate-900">
              {errorState.isPrivate ? 'Private File — Access Denied' : 'File Unavailable'}
            </h1>
            <p className="text-sm text-slate-600 mt-2">{errorState.message}</p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
            >
              Go to FileShare Pro
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <FileCategoryIcon category={file.category} className="w-6 h-6" />
                  <div className="min-w-0">
                    <h1 className="text-lg sm:text-xl font-bold text-slate-900 break-words">
                      {file.originalName}
                    </h1>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-500">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 font-semibold ${getCategoryBadgeClasses(
                          file.category
                        )}`}
                      >
                        .{file.extension.toUpperCase()}
                      </span>
                      <span>{formatBytes(file.size)}</span>
                      <span>&middot;</span>
                      <span>Uploaded {formatDate(file.uploadedAt)}</span>
                      <span>&middot;</span>
                      <span>{file.downloadCount || 0} downloads</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {file.permission === 'download' ? (
                    <a
                      href={downloadUrl}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                        />
                      </svg>
                      Download File
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs font-semibold text-amber-800">
                      Preview Only — Download Disabled
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <FilePreviewContent
                file={file}
                previewUrl={previewUrl}
                downloadUrl={downloadUrl}
                canDownload={file.permission === 'download'}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
