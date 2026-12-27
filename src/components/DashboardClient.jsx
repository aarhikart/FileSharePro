'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  FILE_CATEGORIES,
  formatBytes,
  formatDate,
  getCategoryBadgeClasses,
} from '@/lib/formatters';
import { FileCategoryIcon } from './FileIcon';
import FilePreviewContent from './FilePreviewContent';
import UploadSection from './UploadSection';
import StorageUsageSection from './StorageUsageSection';
import FileDetailsModal from './FileDetailsModal';
import AuthScreen from './AuthScreen';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'upload', label: 'Upload Files' },
  { id: 'all', label: 'All Files' },
  { id: 'shared', label: 'Shared Files' },
  { id: 'storage', label: 'Storage Usage' },
];

export default function DashboardClient({ initialUser = null }) {
  const [user, setUser] = useState(initialUser);
  const [activeTab, setActiveTab] = useState('overview');
  const [files, setFiles] = useState([]);
  const [stats, setStats] = useState({
    totalFiles: 0,
    sharedFiles: 0,
    privateFiles: 0,
    totalBytes: 0,
    totalDownloads: 0,
    quotaBytes: 512 * 1024 * 1024,
    maxFileSizeBytes: 100 * 1024 * 1024,
    byCategory: [],
  });
  const [loading, setLoading] = useState(true);
  const [dbHealthy, setDbHealthy] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sharedFilter, setSharedFilter] = useState('all');

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setDbHealthy(Boolean(res.ok && data.ok));
    } catch {
      setDbHealthy(false);
    }
  }, []);

  const fetchFiles = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'All') params.set('category', category);
      const effectiveShared = activeTab === 'shared' ? 'shared' : sharedFilter;
      if (effectiveShared !== 'all') params.set('shared', effectiveShared);

      const res = await fetch(`/api/files?${params.toString()}`, { cache: 'no-store' });
      if (res.status === 401) {
        setUser(null);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load files.');

      setFiles(data.files || []);
      if (data.stats) setStats(data.stats);

      setSelectedFile((prev) =>
        prev ? (data.files || []).find((f) => f.fileId === prev.fileId) || null : null
      );
    } catch (err) {
      showToast(err.message || 'Unable to load files.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, search, category, sharedFilter, activeTab, showToast]);

  useEffect(() => {
    if (user) {
      fetchHealth();
    }
  }, [user, fetchHealth]);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      fetchFiles();
    }, 150);
    return () => clearTimeout(timer);
  }, [user, fetchFiles]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setFiles([]);
    setSelectedFile(null);
    setPreviewFile(null);
    setDeleteTarget(null);
  };

  const handleCopyLink = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Shareable URL copied to clipboard.');
    } catch {
      showToast('Could not copy automatically — copy from File Details.', 'error');
    }
  };

  const handleUpdateShare = async (fileId, payload) => {
    try {
      const res = await fetch(`/api/files/${fileId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update sharing settings.');

      if (payload.regenerateShareLink) {
        showToast('New share URL generated. Previous link is now invalid.');
      } else if (typeof payload.isShared === 'boolean') {
        showToast(payload.isShared ? 'Public sharing enabled.' : 'File set to private.');
      } else if (payload.permission) {
        showToast(
          payload.permission === 'preview'
            ? 'Updated to Preview Only.'
            : 'Updated to Preview & Download.'
        );
      }
      await fetchFiles();
    } catch (err) {
      showToast(err.message || 'Update failed.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/files/${deleteTarget.fileId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed.');

      if (selectedFile?.fileId === deleteTarget.fileId) setSelectedFile(null);
      if (previewFile?.fileId === deleteTarget.fileId) setPreviewFile(null);
      setDeleteTarget(null);
      showToast(`Deleted "${deleteTarget.originalName}".`);
      await fetchFiles();
    } catch (err) {
      showToast(err.message || 'Could not delete file.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const quotaPct = Math.min(
    100,
    Math.round(((stats.totalBytes || 0) / (stats.quotaBytes || 1)) * 100)
  );

  const showFileManager = activeTab === 'overview' || activeTab === 'all' || activeTab === 'shared';

  if (!user) {
    return (
      <AuthScreen
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
          setActiveTab('overview');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="lg:w-64 lg:shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200">
        <div className="px-5 py-4 lg:py-6 flex items-center justify-between lg:block border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7.5 7.5h-.75A2.25 2.25 0 004.5 9.75v7.5a2.25 2.25 0 002.25 2.25h7.5a2.25 2.25 0 002.25-2.25v-7.5a2.25 2.25 0 00-2.25-2.25h-.75m0-3l-3-3m0 0l-3 3m3-3v11.25"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-tight">FileShare Pro</h1>
              <p className="text-[11px] text-slate-500">Personal Cloud Vault</p>
            </div>
          </div>

          <span
            className={`lg:hidden inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border ${
              dbHealthy === true
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : dbHealthy === false
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                dbHealthy === true
                  ? 'bg-emerald-500'
                  : dbHealthy === false
                  ? 'bg-rose-500'
                  : 'bg-slate-400'
              }`}
            />
            {dbHealthy === true ? 'Atlas Online' : dbHealthy === false ? 'Atlas Offline' : 'Connecting'}
          </span>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'all' && (
                  <span className="ml-2 rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {stats.totalFiles}
                  </span>
                )}
                {item.id === 'shared' && (
                  <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    {stats.sharedFiles}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block p-4 mt-4 mx-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
            <span>Storage Used</span>
            <span>{quotaPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all"
              style={{ width: `${Math.max(quotaPct, stats.totalBytes > 0 ? 3 : 0)}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {formatBytes(stats.totalBytes)} of {formatBytes(stats.quotaBytes)}
          </p>
        </div>

        <div className="p-3 mt-2 lg:mt-4 mx-0 lg:mx-3 lg:mb-4 border-t lg:border lg:rounded-xl border-slate-200 bg-white flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">{user.name}</p>
            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <header className="bg-white border-b border-slate-200 px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Dashboard'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload files from your laptop, manage permissions, and share URLs across any browser.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`hidden lg:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
                dbHealthy === true
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : dbHealthy === false
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  dbHealthy === true
                    ? 'bg-emerald-500'
                    : dbHealthy === false
                    ? 'bg-rose-500'
                    : 'bg-slate-400'
                }`}
              />
              {dbHealthy === true
                ? 'MongoDB Atlas Connected'
                : dbHealthy === false
                ? 'MongoDB Atlas Disconnected'
                : 'Connecting to Atlas...'}
            </span>
            {activeTab !== 'upload' && (
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Upload Files
              </button>
            )}
          </div>
        </header>

        <div className="p-5 sm:p-8 max-w-7xl mx-auto space-y-6">
          {/* Overview Metric Cards */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Total Files</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalFiles}</p>
                <p className="text-xs text-slate-500 mt-1">Stored in Atlas GridFS</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Shared Links Active</p>
                <p className="text-2xl font-bold text-emerald-700 mt-1">{stats.sharedFiles}</p>
                <p className="text-xs text-slate-500 mt-1">{stats.privateFiles} private files</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Total Public Downloads</p>
                <p className="text-2xl font-bold text-indigo-600 mt-1">{stats.totalDownloads}</p>
                <p className="text-xs text-slate-500 mt-1">Across all share URLs</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Storage Used</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {formatBytes(stats.totalBytes)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {quotaPct}% of {formatBytes(stats.quotaBytes)}
                </p>
              </div>
            </div>
          )}

          {/* Upload Section */}
          {(activeTab === 'upload' || activeTab === 'overview') && (
            <UploadSection
              maxFileSizeBytes={stats.maxFileSizeBytes}
              onUploadComplete={fetchFiles}
              onCopyLink={handleCopyLink}
            />
          )}

          {/* Storage Usage Section */}
          {activeTab === 'storage' && <StorageUsageSection stats={stats} />}

          {/* File Explorer (All Files / Shared Files / Overview) */}
          {showFileManager && (
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-200 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {activeTab === 'shared' ? 'Shared Files' : 'All Files'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {activeTab === 'shared'
                        ? 'Files currently accessible via their unique shareable URLs.'
                        : 'Manage your uploaded files, sharing permissions, previews, and downloads.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative flex-1 sm:flex-initial sm:w-64">
                      <svg
                        className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                        />
                      </svg>
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search files..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {activeTab !== 'shared' && (
                      <select
                        value={sharedFilter}
                        onChange={(e) => setSharedFilter(e.target.value)}
                        aria-label="Filter by sharing status"
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="all">All Visibility</option>
                        <option value="shared">Shared Only</option>
                        <option value="private">Private Only</option>
                      </select>
                    )}
                  </div>
                </div>

                {/* File Type Filters */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {FILE_CATEGORIES.map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  Loading files from MongoDB Atlas...
                </div>
              ) : files.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-sm font-semibold text-slate-800">No matching files found</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {search || category !== 'All' || sharedFilter !== 'all'
                      ? 'Try clearing your search or category filters.'
                      : 'Upload your first file above to generate a shareable URL.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-5">File</th>
                        <th className="py-3 px-4">Format</th>
                        <th className="py-3 px-4">Size</th>
                        <th className="py-3 px-4">Uploaded</th>
                        <th className="py-3 px-4">Sharing</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {files.map((file) => (
                        <tr key={file.fileId} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-5 max-w-[260px]">
                            <div className="flex items-center gap-3 min-w-0">
                              <FileCategoryIcon category={file.category} className="w-5 h-5" />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => setSelectedFile(file)}
                                  className="font-medium text-slate-900 hover:text-indigo-600 truncate block max-w-full text-left"
                                  title={file.originalName}
                                >
                                  {file.originalName}
                                </button>
                                <p className="text-xs text-slate-400">
                                  {file.downloadCount || 0} downloads
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${getCategoryBadgeClasses(
                                file.category
                              )}`}
                            >
                              .{file.extension.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                            {formatBytes(file.size)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-500">
                            {formatDate(file.uploadedAt)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateShare(file.fileId, { isShared: !file.isShared })
                              }
                              title="Click to toggle public sharing"
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                                file.isShared
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  file.isShared ? 'bg-emerald-500' : 'bg-slate-400'
                                }`}
                              />
                              {file.isShared
                                ? file.permission === 'preview'
                                  ? 'Preview Only'
                                  : 'Shared'
                                : 'Private'}
                            </button>
                          </td>
                          <td className="py-3.5 px-5 whitespace-nowrap text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {file.isShared ? (
                                <button
                                  type="button"
                                  onClick={() => handleCopyLink(file.shareUrl)}
                                  className="rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
                                >
                                  Copy Share Link
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateShare(file.fileId, { isShared: true })
                                  }
                                  className="rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 transition-colors"
                                >
                                  Enable Share
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setPreviewFile(file)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                              >
                                Preview
                              </button>

                              <button
                                type="button"
                                onClick={() => setSelectedFile(file)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                              >
                                Details
                              </button>

                              <a
                                href={`/api/files/${file.fileId}/download`}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                              >
                                Download
                              </a>

                              <button
                                type="button"
                                onClick={() => setDeleteTarget(file)}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition-colors"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      </main>

      {/* File Details Modal */}
      <FileDetailsModal
        file={selectedFile}
        onClose={() => setSelectedFile(null)}
        onUpdateShare={handleUpdateShare}
        onCopyLink={handleCopyLink}
        onPreview={(file) => {
          setSelectedFile(null);
          setPreviewFile(file);
        }}
        onDelete={(file) => {
          setSelectedFile(null);
          setDeleteTarget(file);
        }}
      />

      {/* Preview Modal */}
      {previewFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          onClick={() => setPreviewFile(null)}
        >
          <div
            className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-slate-900 truncate">
                  {previewFile.originalName}
                </h3>
                <p className="text-xs text-slate-500">
                  {previewFile.typeLabel} &middot; {formatBytes(previewFile.size)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`/api/files/${previewFile.fileId}/download`}
                  className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 transition-colors"
                >
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Close preview"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-5">
              <FilePreviewContent
                file={previewFile}
                previewUrl={`/api/files/${previewFile.fileId}/download?mode=inline`}
                downloadUrl={`/api/files/${previewFile.fileId}/download`}
                canDownload
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900">Delete File Permanently?</h3>
            <p className="text-sm text-slate-600 mt-2">
              This will permanently remove{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.originalName}</span> and
              its stored file chunks from MongoDB Atlas. Any existing share link will stop working.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete File'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`rounded-xl px-4 py-3 text-sm font-medium shadow-lg border ${
              toast.tone === 'error'
                ? 'bg-rose-600 text-white border-rose-700'
                : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}
