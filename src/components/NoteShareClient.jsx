'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { formatDate } from '@/lib/formatters';

export default function NoteShareClient({ shareId }) {
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);
  const [note, setNote] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editorName, setEditorName] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const fetchSharedNote = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      try {
        const res = await fetch(`/api/notes/share/${encodeURIComponent(shareId)}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorState({
            status: res.status,
            isPrivate: Boolean(data.isPrivate),
            message: data.error || 'Unable to access shared note.',
          });
          return;
        }
        setErrorState(null);
        setNote(data.note);
        if (!dirty) {
          setTitle(data.note.title);
          setContent(data.note.content);
        }
      } catch {
        if (!silent) {
          setErrorState({
            status: 500,
            isPrivate: false,
            message: 'Network error while loading shared note.',
          });
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [shareId, dirty]
  );

  useEffect(() => {
    fetchSharedNote();
  }, [fetchSharedNote]);

  // Live sync every 3 seconds when user is not holding unsaved local edits
  useEffect(() => {
    if (errorState || dirty || !note) return;
    const interval = setInterval(() => {
      fetchSharedNote({ silent: true });
    }, 3000);
    return () => clearInterval(interval);
  }, [errorState, dirty, note, fetchSharedNote]);

  const handleSaveChanges = async () => {
    if (!note || note.permission !== 'edit') return;
    setSaving(true);
    setStatusMsg('');
    try {
      const res = await fetch(`/api/notes/share/${encodeURIComponent(shareId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || 'Untitled Note',
          content,
          editorName: editorName.trim() || 'Shared Visitor',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Unable to save changes.');
        return;
      }
      setNote(data.note);
      setTitle(data.note.title);
      setContent(data.note.content);
      setDirty(false);
      setStatusMsg('Saved live!');
      setTimeout(() => setStatusMsg(''), 2500);
    } catch {
      setStatusMsg('Network error while saving.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setStatusMsg('Copied to clipboard!');
      setTimeout(() => setStatusMsg(''), 2200);
    } catch {
      setStatusMsg('Copy failed — select text manually.');
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'note').replace(/[^a-zA-Z0-9._-]+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
          <span className="text-xs font-medium text-slate-500">Live Shared Notepad</span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center text-sm text-slate-500">
            Loading live notepad...
          </div>
        ) : errorState ? (
          <div className="max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
            <h1 className="text-lg font-bold text-slate-900">
              {errorState.isPrivate ? 'Private Note — Access Denied' : 'Note Unavailable'}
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
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="min-w-0 flex-1">
                {note.permission === 'edit' ? (
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full text-xl font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                ) : (
                  <h1 className="text-xl font-bold text-slate-900">{note.title}</h1>
                )}

                <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-500">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold ${
                      note.permission === 'edit'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {note.permission === 'edit' ? 'Live Edit Enabled' : 'View Only'}
                  </span>
                  <span>Updated {formatDate(note.updatedAt)}</span>
                  <span>&middot;</span>
                  <span>By {note.lastEditedBy}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Copy Text
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Download .txt
                </button>
                {note.permission === 'edit' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveChanges}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                )}
              </div>
            </div>

            {note.permission === 'edit' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="text"
                    value={editorName}
                    onChange={(e) => setEditorName(e.target.value)}
                    placeholder="Your name (optional, shown on save)"
                    className="w-full sm:w-64 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-medium text-slate-500">
                    {statusMsg || (dirty ? 'Unsaved edits — click Save Changes' : 'Live sync active')}
                  </span>
                </div>
                <textarea
                  rows={16}
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    setDirty(true);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm font-mono text-slate-900 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            ) : (
              <div>
                {statusMsg && (
                  <p className="text-xs font-medium text-emerald-700 mb-2">{statusMsg}</p>
                )}
                <div className="rounded-xl border border-slate-200 bg-slate-950 text-slate-100 p-5 max-h-[70vh] overflow-auto">
                  <pre className="text-xs sm:text-sm font-mono whitespace-pre-wrap break-words leading-relaxed">
                    {note.content}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
