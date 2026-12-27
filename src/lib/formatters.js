export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(idx === 0 ? 0 : 1) : value.toFixed(2)} ${units[idx]}`;
}

export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const FILE_CATEGORIES = [
  'All',
  'PDF',
  'Images',
  'Documents',
  'Spreadsheets',
  'Presentations',
  'Text',
  'Archives',
  'Media',
];

export function getCategoryBadgeClasses(category) {
  switch (category) {
    case 'PDF':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Images':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Documents':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Spreadsheets':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Presentations':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Text':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'Archives':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    case 'Media':
      return 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function serializeFileDoc(doc, origin = '') {
  const sharePath = `/share/${doc.shareId}`;
  return {
    fileId: doc.fileId,
    shareId: doc.shareId,
    sharePath,
    shareUrl: origin ? `${origin}${sharePath}` : sharePath,
    originalName: doc.originalName,
    extension: doc.extension,
    mimeType: doc.mimeType,
    category: doc.category,
    typeLabel: doc.typeLabel,
    previewType: doc.previewType,
    size: doc.size,
    isShared: Boolean(doc.isShared),
    permission: doc.permission === 'preview' ? 'preview' : 'download',
    downloadCount: doc.downloadCount || 0,
    uploadedAt: doc.uploadedAt instanceof Date ? doc.uploadedAt.toISOString() : doc.uploadedAt,
  };
}
