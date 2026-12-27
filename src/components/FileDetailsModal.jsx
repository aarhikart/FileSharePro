'use client';

import { useState } from 'react';
import { formatBytes, formatDate, getCategoryBadgeClasses } from '@/lib/formatters';
import { FileCategoryIcon } from './FileIcon';

export default function FileDetailsModal({
  file,
  onClose,
  onUpdateShare,
  onCopyLink,
  onPreview,
  onDelete,
}) {
  const [updating, setUpdating] = useState(false);

  if (!file) return null;

  const handlePatch = async (payload) => {
    setUpdating(true);
    try {
      await onUpdateShare(file.fileId, payload);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <FileCategoryIcon category={file.category} className="w-6 h-6" />
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900 truncate">
                {file.originalName}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getCategoryBadgeClasses(
                    file.category
                  )}`}
                >
                  .{file.extension.toUpperCase()}
                </span>
                <span className="text-xs text-slate-500">{file.typeLabel}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label="Close details"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
              <p className="text-xs text-slate-500">File Size</p>
              <p className="font-semibold text-slate-900 mt-0.5">{formatBytes(file.size)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
              <p className="text-xs text-slate-500">Downloads</p>
              <p className="font-semibold text-slate-900 mt-0.5">{file.downloadCount || 0}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
              <p className="text-xs text-slate-500">Uploaded</p>
              <p className="font-medium text-slate-900 mt-0.5 text-xs">{formatDate(file.uploadedAt)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
              <p className="text-xs text-slate-500">MIME Type</p>
              <p className="font-mono text-slate-800 mt-0.5 text-xs truncate" title={file.mimeType}>
                {file.mimeType}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">Share Link Access</p>
                <p className="text-xs text-slate-500">
                  {file.isShared
                    ? 'Anyone with the unique URL can access this file.'
                    : 'Private — public requests to the share URL are blocked (403).'}
                </p>
              </div>
              <button
                type="button"
                disabled={updating}
                onClick={() => handlePatch({ isShared: !file.isShared })}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  file.isShared ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
                role="switch"
                aria-checked={file.isShared}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    file.isShared ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {file.isShared && (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <span className="text-xs font-medium text-slate-700">Visitor Permission</span>
                  <select
                    disabled={updating}
                    value={file.permission}
                    onChange={(e) => handlePatch({ permission: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="download">Allow Preview &amp; Direct Download</option>
                    <option value="preview">Preview Only (Block Download)</option>
                  </select>
                </div>

                <div className="pt-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Unique Shareable URL
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={file.shareUrl}
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-700 select-all"
                    />
                    <button
                      type="button"
                      onClick={() => onCopyLink(file.shareUrl)}
                      className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors shrink-0"
                    >
                      Copy Link
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <a
                      href={file.sharePath}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      Open public share page &rarr;
                    </a>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handlePatch({ regenerateShareLink: true })}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800 disabled:opacity-50"
                    >
                      Regenerate new URL
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onPreview(file)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Preview
              </button>
              <a
                href={`/api/files/${file.fileId}/download`}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Download
              </a>
            </div>
            <button
              type="button"
              onClick={() => onDelete(file)}
              className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100 transition-colors"
            >
              Delete File
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
