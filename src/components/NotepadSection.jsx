'use client';

import { useCallback, useEffect, useState } from 'react';
import { formatBytes, formatDate } from '@/lib/formatters';

export default function NotepadSection({ onCopyLink, onToast }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [activeNoteId, setActiveNoteId] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isShared, setIsShared] = useState(true);
  const [permission, setPermission] = useState('edit');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const activeNote = notes.find((n) => n.noteId === activeNoteId) || null;

  const fetchNotes = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      const res = await fetch(`/api/notes?${params.toString()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const list = data.notes || [];
      setNotes(list);

      if (activeNoteId && !dirty) {
        const refreshed = list.find((n) => n.noteId === activeNoteId);
        if (refreshed) {
          setTitle(refreshed.title);
          setContent(refreshed.content);
          setIsShared(refreshed.isShared);
          setPermission(refreshed.permission);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [search, activeNoteId, dirty]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotes();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchNotes]);

  // Live sync every 3 seconds when viewing an existing saved note with no unsaved local edits
  useEffect(() => {
    if (!activeNoteId || dirty) return;
    const interval = setInterval(() => {
      fetchNotes();
    }, 3000);
    return () => clearInterval(interval);
  }, [activeNoteId, dirty, fetchNotes]);

  const startNewNote = () => {
    setActiveNoteId(null);
    setTitle('');
    setContent('');
    setIsShared(true);
    setPermission('edit');
    setDirty(false);
  };

  const selectNote = (note) => {
    setActiveNoteId(note.noteId);
    setTitle(note.title);
    setContent(note.content);
    setIsShared(note.isShared);
    setPermission(note.permission);
    setDirty(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!content.trim()) {
      onToast('Paste or type some text in the notepad first.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (!activeNoteId) {
        const res = await fetch('/api/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim() || 'Untitled Note',
            content,
            isShared,
            permission,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to save note.');
        setActiveNoteId(data.note.noteId);
        setTitle(data.note.title);
        setDirty(false);
        onToast('Live notepad saved! Share URL is ready.');
        await fetchNotes();
      } else {
        const res = await fetch(`/api/notes/${activeNoteId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim() || 'Untitled Note',
            content,
            isShared,
            permission,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to update note.');
        setDirty(false);
        onToast('Live notepad updated.');
        await fetchNotes();
      }
    } catch (err) {
      onToast(err.message || 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (noteId, payload, toastMsg) => {
    try {
      const res = await fetch(`/api/notes/${noteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed.');
      if (noteId === activeNoteId) {
        setIsShared(data.note.isShared);
        setPermission(data.note.permission);
      }
      onToast(toastMsg);
      await fetchNotes();
    } catch (err) {
      onToast(err.message || 'Update failed.', 'error');
    }
  };

  const handleDeleteNote = async (note) => {
    try {
      const res = await fetch(`/api/notes/${note.noteId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      if (activeNoteId === note.noteId) {
        startNewNote();
      }
      onToast(`Deleted "${note.title}".`);
      await fetchNotes();
    } catch (err) {
      onToast(err.message || 'Could not delete note.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Notepad Composer / Editor */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {activeNote ? 'Editing Live Notepad' : 'Live Shareable Notepad'}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Paste text, code, or notes to generate a live URL. Visitors can view or edit in real
              time based on your permission setting.
            </p>
          </div>
          {activeNote && (
            <button
              type="button"
              onClick={startNewNote}
              className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              + New Note
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
            placeholder="Note title (e.g. Meeting Notes, API Snippet, Checklist)"
            className="md:col-span-6 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <label className="md:col-span-3 inline-flex items-center gap-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isShared}
              onChange={(e) => {
                setIsShared(e.target.checked);
                setDirty(true);
              }}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Enable share URL
          </label>

          <select
            value={permission}
            disabled={!isShared}
            onChange={(e) => {
              setPermission(e.target.value);
              setDirty(true);
            }}
            aria-label="Note visitor permission"
            className="md:col-span-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            <option value="edit">Allow Visitors to Edit (Live)</option>
            <option value="view">View Only (Read-Only)</option>
          </select>
        </div>

        <div>
          <textarea
            rows={10}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setDirty(true);
            }}
            placeholder="Paste or type anything here..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm font-mono text-slate-900 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              {content.length.toLocaleString()} characters ({formatBytes(new Blob([content]).size)})
              {activeNote && !dirty && ' • Live syncing'}
              {dirty && ' • Unsaved changes'}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {saving
                ? 'Saving...'
                : activeNote
                ? 'Save Changes'
                : 'Save & Generate Live URL'}
            </button>
          </div>
        </div>

        {activeNote && activeNote.isShared && (
          <div className="rounded-xl bg-indigo-50/80 border border-indigo-200 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-indigo-900">
                Live Shareable Notepad URL ({activeNote.permission === 'edit' ? 'Collaborative Edit Enabled' : 'View Only'})
              </span>
              <div className="flex items-center gap-3">
                <a
                  href={activeNote.sharePath}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                >
                  Open Live Page &rarr;
                </a>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickPatch(
                      activeNote.noteId,
                      { regenerateShareLink: true },
                      'Generated a new live notepad URL.'
                    )
                  }
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Regenerate URL
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={activeNote.shareUrl}
                className="flex-1 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-mono text-slate-800 select-all"
              />
              <button
                type="button"
                onClick={() => onCopyLink(activeNote.shareUrl)}
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors shrink-0"
              >
                Copy Link
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Saved Notes List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              My Saved Notes ({notes.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Only notes created under your account appear here.
            </p>
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
            className="sm:w-64 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading your notes...</div>
        ) : notes.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-800">No saved notes yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Paste text above and click &ldquo;Save &amp; Generate Live URL&rdquo; to share a live
              notepad.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notes.map((note) => (
              <div
                key={note.noteId}
                className={`p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors ${
                  activeNoteId === note.noteId ? 'bg-indigo-50/40' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => selectNote(note)}
                      className="text-sm font-semibold text-slate-900 hover:text-indigo-600 truncate text-left"
                    >
                      {note.title}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickPatch(
                          note.noteId,
                          { isShared: !note.isShared },
                          note.isShared ? 'Note set to private.' : 'Live sharing enabled.'
                        )
                      }
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        !note.isShared
                          ? 'bg-slate-100 text-slate-600 border-slate-200'
                          : note.permission === 'edit'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {!note.isShared
                        ? 'Private'
                        : note.permission === 'edit'
                        ? 'Live Edit'
                        : 'View Only'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-1 font-mono">
                    {note.content.slice(0, 120)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Updated {formatDate(note.updatedAt)} &middot; Last edited by {note.lastEditedBy}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {note.isShared && (
                    <button
                      type="button"
                      onClick={() => onCopyLink(note.shareUrl)}
                      className="rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
                    >
                      Copy Link
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => selectNote(note)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    Open / Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note)}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
