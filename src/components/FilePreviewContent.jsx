'use client';

import { useEffect, useState } from 'react';

export default function FilePreviewContent({ file, previewUrl, downloadUrl, canDownload = true }) {
  const [textContent, setTextContent] = useState('');
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState('');

  useEffect(() => {
    if (!file || file.previewType !== 'text' || !previewUrl) return;

    let cancelled = false;
    setTextLoading(true);
    setTextError('');

    fetch(previewUrl)
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load text preview.');
        const text = await res.text();
        if (!cancelled) {
          setTextContent(text.slice(0, 250000));
        }
      })
      .catch((err) => {
        if (!cancelled) setTextError(err.message || 'Failed to load preview.');
      })
      .finally(() => {
        if (!cancelled) setTextLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [file, previewUrl]);

  if (!file) return null;

  if (file.previewType === 'image') {
    return (
      <div className="flex items-center justify-center bg-slate-900/5 rounded-xl p-4 min-h-[320px] max-h-[70vh] overflow-auto">
        <img
          src={previewUrl}
          alt={file.originalName}
          className="max-w-full max-h-[62vh] object-contain rounded-lg shadow-sm"
        />
      </div>
    );
  }

  if (file.previewType === 'pdf') {
    return (
      <div className="w-full h-[68vh] min-h-[400px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
        <iframe
          src={previewUrl}
          title={file.originalName}
          className="w-full h-full border-0"
        />
      </div>
    );
  }

  if (file.previewType === 'text') {
    if (textLoading) {
      return (
        <div className="flex items-center justify-center h-64 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
          Loading text preview...
        </div>
      );
    }
    if (textError) {
      return (
        <div className="flex items-center justify-center h-64 rounded-xl border border-rose-200 bg-rose-50 text-sm text-rose-700">
          {textError}
        </div>
      );
    }
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-950 text-slate-100 p-4 max-h-[65vh] overflow-auto">
        <pre className="text-xs sm:text-sm font-mono whitespace-pre-wrap break-words leading-relaxed">
          {textContent || '(Empty text file)'}
        </pre>
      </div>
    );
  }

  if (file.previewType === 'video') {
    return (
      <div className="flex items-center justify-center bg-black rounded-xl overflow-hidden max-h-[65vh]">
        <video controls className="w-full max-h-[65vh]" src={previewUrl}>
          Your browser does not support video playback.
        </video>
      </div>
    );
  }

  if (file.previewType === 'audio') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-10">
        <p className="text-sm font-medium text-slate-700">{file.originalName}</p>
        <audio controls className="w-full max-w-md" src={previewUrl}>
          Your browser does not support audio playback.
        </audio>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14">
      <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-slate-800">
        In-browser preview is not available for .{file.extension.toUpperCase()} files
      </p>
      <p className="text-xs text-slate-500 mt-1 max-w-md">
        {canDownload
          ? 'Download the file directly to open it with your preferred application.'
          : 'This file is set to Preview Only and does not support browser rendering.'}
      </p>
      {canDownload && downloadUrl && (
        <a
          href={downloadUrl}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
        >
          Download File
        </a>
      )}
    </div>
  );
}
