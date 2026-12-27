'use client';

import { useRef, useState } from 'react';
import { formatBytes } from '@/lib/formatters';

const SUPPORTED_SUMMARY = [
  { label: 'PDF', exts: '.pdf' },
  { label: 'Images', exts: '.jpg, .jpeg, .png, .webp, .gif' },
  { label: 'Spreadsheets', exts: '.xls, .xlsx, .csv' },
  { label: 'Word', exts: '.doc, .docx' },
  { label: 'PowerPoint', exts: '.ppt, .pptx' },
  { label: 'Text & Data', exts: '.txt, .md, .json' },
  { label: 'Archives', exts: '.zip, .rar, .7z' },
  { label: 'Media', exts: '.mp4, .webm, .mp3, .wav' },
];

export default function UploadSection({ maxFileSizeBytes, onUploadComplete, onCopyLink }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [defaultShared, setDefaultShared] = useState(true);
  const [defaultPermission, setDefaultPermission] = useState('download');
  const [uploads, setUploads] = useState([]);

  const updateUploadItem = (id, patch) => {
    setUploads((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const uploadSingleFile = (file, itemId, isShared, permission) => {
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append('file', file);
      formData.append('isShared', String(isShared));
      formData.append('permission', permission);

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
          updateUploadItem(itemId, {
            progress: percent,
            loadedBytes: event.loaded,
            status: 'uploading',
          });
        }
      });

      xhr.addEventListener('load', () => {
        try {
          const data = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300 && data.ok) {
            updateUploadItem(itemId, {
              progress: 100,
              loadedBytes: file.size,
              status: 'completed',
              uploadedFile: data.file,
              error: '',
            });
            resolve(true);
          } else {
            updateUploadItem(itemId, {
              status: 'error',
              error: data.error || `Upload failed (${xhr.status})`,
            });
            resolve(false);
          }
        } catch {
          updateUploadItem(itemId, {
            status: 'error',
            error: 'Unexpected server response.',
          });
          resolve(false);
        }
      });

      xhr.addEventListener('error', () => {
        updateUploadItem(itemId, {
          status: 'error',
          error: 'Network error while uploading.',
        });
        resolve(false);
      });

      xhr.open('POST', '/api/files/upload');
      xhr.send(formData);
    });
  };

  const handleFilesSelected = async (fileList) => {
    const selected = Array.from(fileList || []);
    if (selected.length === 0) return;

    const batch = selected.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      file,
      name: file.name,
      size: file.size,
      progress: 0,
      loadedBytes: 0,
      status: 'uploading',
      error: '',
      uploadedFile: null,
    }));

    setUploads((prev) => [...batch, ...prev]);

    const sharedSetting = defaultShared;
    const permissionSetting = defaultPermission;

    let anySuccess = false;
    await Promise.all(
      batch.map(async (item) => {
        const ok = await uploadSingleFile(item.file, item.id, sharedSetting, permissionSetting);
        if (ok) anySuccess = true;
      })
    );

    if (anySuccess && onUploadComplete) {
      onUploadComplete();
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFilesSelected(e.dataTransfer?.files);
  };

  const clearCompleted = () => {
    setUploads((prev) => prev.filter((item) => item.status === 'uploading'));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Upload Files</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Upload single or multiple files securely into your personal cloud vault (up to{' '}
              {formatBytes(maxFileSizeBytes || 100 * 1024 * 1024)} per file).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={defaultShared}
                onChange={(e) => setDefaultShared(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Enable public share link
            </label>
            <select
              value={defaultPermission}
              onChange={(e) => setDefaultPermission(e.target.value)}
              disabled={!defaultShared}
              className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              aria-label="Default share permission"
            >
              <option value="download">Allow Preview &amp; Download</option>
              <option value="preview">Preview Only (No Download)</option>
            </select>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/70 scale-[1.005]'
              : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mb-4 shadow-sm">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"
              />
            </svg>
          </div>
          <p className="text-base font-semibold text-slate-800">
            Drop files here or <span className="text-indigo-600 underline decoration-indigo-300">browse from your laptop</span>
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            Supports single or multiple files — PDF, Images, Word, Excel, PowerPoint, TXT, ZIP &amp; Media
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {SUPPORTED_SUMMARY.map((item) => (
            <div
              key={item.label}
              className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2"
            >
              <p className="text-xs font-semibold text-slate-700">{item.label}</p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.exts}</p>
            </div>
          ))}
        </div>
      </div>

      {uploads.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Upload Activity ({uploads.length})
            </h3>
            <button
              type="button"
              onClick={clearCompleted}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
            >
              Clear finished
            </button>
          </div>

          <div className="space-y-3">
            {uploads.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.status === 'uploading'
                        ? `${formatBytes(item.loadedBytes)} of ${formatBytes(item.size)} (${item.progress}%)`
                        : `${formatBytes(item.size)}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.status === 'uploading' && (
                      <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 border border-indigo-200">
                        {item.progress}%
                      </span>
                    )}
                    {item.status === 'completed' && (
                      <>
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200">
                          Uploaded
                        </span>
                        {item.uploadedFile?.isShared && (
                          <button
                            type="button"
                            onClick={() => onCopyLink(item.uploadedFile.shareUrl)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 transition-colors"
                          >
                            Copy Share Link
                          </button>
                        )}
                      </>
                    )}
                    {item.status === 'error' && (
                      <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 border border-rose-200">
                        Failed
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      item.status === 'error'
                        ? 'bg-rose-500'
                        : item.status === 'completed'
                        ? 'bg-emerald-500'
                        : 'bg-indigo-600'
                    }`}
                    style={{ width: `${item.status === 'error' ? 100 : item.progress}%` }}
                  />
                </div>

                {item.error && (
                  <p className="mt-2 text-xs text-rose-600 font-medium">{item.error}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
