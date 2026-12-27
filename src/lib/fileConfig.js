import crypto from 'crypto';

export const ALLOWED_FILE_TYPES = {
  pdf: {
    category: 'PDF',
    label: 'PDF Document',
    mimes: ['application/pdf'],
    preview: 'pdf',
  },
  jpg: {
    category: 'Images',
    label: 'JPEG Image',
    mimes: ['image/jpeg', 'image/pjpeg'],
    preview: 'image',
  },
  jpeg: {
    category: 'Images',
    label: 'JPEG Image',
    mimes: ['image/jpeg', 'image/pjpeg'],
    preview: 'image',
  },
  png: {
    category: 'Images',
    label: 'PNG Image',
    mimes: ['image/png'],
    preview: 'image',
  },
  webp: {
    category: 'Images',
    label: 'WEBP Image',
    mimes: ['image/webp'],
    preview: 'image',
  },
  gif: {
    category: 'Images',
    label: 'GIF Image',
    mimes: ['image/gif'],
    preview: 'image',
  },
  xls: {
    category: 'Spreadsheets',
    label: 'Excel Spreadsheet',
    mimes: [
      'application/vnd.ms-excel',
      'application/msexcel',
      'application/octet-stream',
    ],
    preview: 'none',
  },
  xlsx: {
    category: 'Spreadsheets',
    label: 'Excel Workbook',
    mimes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/octet-stream',
    ],
    preview: 'none',
  },
  csv: {
    category: 'Spreadsheets',
    label: 'CSV File',
    mimes: ['text/csv', 'application/csv', 'text/plain', 'application/vnd.ms-excel'],
    preview: 'text',
  },
  doc: {
    category: 'Documents',
    label: 'Word Document',
    mimes: ['application/msword', 'application/octet-stream'],
    preview: 'none',
  },
  docx: {
    category: 'Documents',
    label: 'Word Document',
    mimes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/octet-stream',
    ],
    preview: 'none',
  },
  ppt: {
    category: 'Presentations',
    label: 'PowerPoint Presentation',
    mimes: ['application/vnd.ms-powerpoint', 'application/octet-stream'],
    preview: 'none',
  },
  pptx: {
    category: 'Presentations',
    label: 'PowerPoint Presentation',
    mimes: [
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/octet-stream',
    ],
    preview: 'none',
  },
  txt: {
    category: 'Text',
    label: 'Plain Text',
    mimes: ['text/plain'],
    preview: 'text',
  },
  md: {
    category: 'Text',
    label: 'Markdown',
    mimes: ['text/markdown', 'text/plain', 'application/octet-stream'],
    preview: 'text',
  },
  json: {
    category: 'Text',
    label: 'JSON Data',
    mimes: ['application/json', 'text/json', 'text/plain'],
    preview: 'text',
  },
  zip: {
    category: 'Archives',
    label: 'ZIP Archive',
    mimes: [
      'application/zip',
      'application/x-zip-compressed',
      'multipart/x-zip',
      'application/octet-stream',
    ],
    preview: 'none',
  },
  rar: {
    category: 'Archives',
    label: 'RAR Archive',
    mimes: [
      'application/vnd.rar',
      'application/x-rar-compressed',
      'application/octet-stream',
    ],
    preview: 'none',
  },
  '7z': {
    category: 'Archives',
    label: '7-Zip Archive',
    mimes: ['application/x-7z-compressed', 'application/octet-stream'],
    preview: 'none',
  },
  mp4: {
    category: 'Media',
    label: 'MP4 Video',
    mimes: ['video/mp4'],
    preview: 'video',
  },
  webm: {
    category: 'Media',
    label: 'WebM Video',
    mimes: ['video/webm'],
    preview: 'video',
  },
  mp3: {
    category: 'Media',
    label: 'MP3 Audio',
    mimes: ['audio/mpeg', 'audio/mp3'],
    preview: 'audio',
  },
  wav: {
    category: 'Media',
    label: 'WAV Audio',
    mimes: ['audio/wav', 'audio/x-wav', 'audio/wave'],
    preview: 'audio',
  },
};

export const BLOCKED_EXTENSIONS = new Set([
  'exe', 'bat', 'cmd', 'sh', 'ps1', 'msi', 'dll', 'vbs', 'vbe',
  'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'php', 'py', 'rb', 'pl',
  'html', 'htm', 'svg', 'jar', 'com', 'scr', 'pif', 'hta', 'cpl',
]);

export function getMaxFileSizeMB() {
  const parsed = Number(process.env.MAX_FILE_SIZE_MB || '100');
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 100;
}

export function getMaxFileSizeBytes() {
  return getMaxFileSizeMB() * 1024 * 1024;
}

export function getStorageQuotaMB() {
  const parsed = Number(process.env.STORAGE_QUOTA_MB || String(5 * 1024 * 1024));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5 * 1024 * 1024;
}

export function getStorageQuotaBytes() {
  return getStorageQuotaMB() * 1024 * 1024;
}

export function sanitizeFilename(rawName) {
  if (!rawName || typeof rawName !== 'string') {
    return 'unnamed-file';
  }
  // Strip directory components and unsafe characters to prevent path traversal
  const base = rawName.split(/[/\\]/).pop() || 'unnamed-file';
  const cleaned = base
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/\.\.+/g, '.')
    .replace(/[<>:"|?*]/g, '_')
    .trim();
  return cleaned.slice(0, 200) || 'unnamed-file';
}

export function getExtension(filename) {
  const parts = filename.toLowerCase().split('.');
  if (parts.length < 2) return '';
  return parts.pop().replace(/[^a-z0-9]/g, '');
}

export function verifyMagicBytes(ext, headerBuffer) {
  if (!headerBuffer || headerBuffer.byteLength === 0) {
    return false;
  }
  const bytes = new Uint8Array(headerBuffer);

  switch (ext) {
    case 'pdf': {
      // %PDF-
      return (
        bytes.length >= 4 &&
        bytes[0] === 0x25 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x44 &&
        bytes[3] === 0x46
      );
    }
    case 'png': {
      // 89 50 4E 47 0D 0A 1A 0A
      return (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );
    }
    case 'jpg':
    case 'jpeg': {
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    case 'webp': {
      // RIFF....WEBP
      return (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    }
    case 'gif': {
      // GIF87a or GIF89a
      return (
        bytes.length >= 6 &&
        bytes[0] === 0x47 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x38 &&
        (bytes[4] === 0x37 || bytes[4] === 0x39) &&
        bytes[5] === 0x61
      );
    }
    case 'zip':
    case 'docx':
    case 'xlsx':
    case 'pptx': {
      // PK\x03\x04 or PK\x05\x06 (empty zip)
      return (
        bytes.length >= 4 &&
        bytes[0] === 0x50 &&
        bytes[1] === 0x4b &&
        ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
          (bytes[2] === 0x05 && bytes[3] === 0x06))
      );
    }
    default:
      return true;
  }
}

export function validateUploadFile(file, headerBuffer) {
  const sanitizedName = sanitizeFilename(file.name);
  const ext = getExtension(sanitizedName);

  if (!ext || BLOCKED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: `File type ".${ext || 'unknown'}" is not permitted for security reasons.`,
    };
  }

  const rule = ALLOWED_FILE_TYPES[ext];
  if (!rule) {
    return {
      ok: false,
      error: `Unsupported file extension ".${ext}".`,
    };
  }

  const reportedMime = (file.type || 'application/octet-stream').toLowerCase().split(';')[0].trim();
  if (!rule.mimes.includes(reportedMime)) {
    return {
      ok: false,
      error: `Invalid MIME type "${reportedMime}" for .${ext} file.`,
    };
  }

  if (typeof file.size !== 'number' || file.size <= 0) {
    return {
      ok: false,
      error: 'Empty files (0 bytes) cannot be uploaded.',
    };
  }

  const maxBytes = getMaxFileSizeBytes();
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `File exceeds the maximum allowed size of ${getMaxFileSizeMB()} MB.`,
    };
  }

  if (headerBuffer && !verifyMagicBytes(ext, headerBuffer)) {
    return {
      ok: false,
      error: `File contents do not match the declared .${ext} format.`,
    };
  }

  const canonicalMime =
    reportedMime === 'application/octet-stream' ? rule.mimes[0] : reportedMime;

  return {
    ok: true,
    sanitizedName,
    ext,
    mimeType: canonicalMime,
    category: rule.category,
    typeLabel: rule.label,
    previewType: rule.preview,
  };
}

export function generateFileId() {
  return crypto.randomUUID();
}

export function generateShareId() {
  return crypto.randomBytes(16).toString('base64url');
}

export function isValidFileId(id) {
  return typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export function isValidShareId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(id);
}

export function buildContentDisposition(disposition, filename) {
  const safeAscii = sanitizeFilename(filename).replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '\\"');
  const encoded = encodeURIComponent(sanitizeFilename(filename));
  return `${disposition}; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
}
