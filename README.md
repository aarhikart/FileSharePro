# FileShare Pro

A personal cloud file-sharing platform built exclusively with **Next.js (App Router)**, **MongoDB Atlas (with GridFS)**, **Tailwind CSS**, **JavaScript**, **HTML**, and **CSS**.

## Key Features

- **Multi-File Upload with Live Progress**: Drag-and-drop or browse single/multiple files with real-time byte-by-byte upload progress (`XMLHttpRequest`), extension/MIME/magic-byte validation, and configurable per-file upload limits (`MAX_FILE_SIZE_MB=100`).
- **MongoDB Atlas GridFS Byte Storage**: File metadata is stored in the `file_metadata` collection while actual file bytes are streamed in 255 KB chunks into MongoDB Atlas GridFS (`uploads.files` and `uploads.chunks`).
- **Unique Shareable URLs & Permissions**:
  - Unpredictable 128-bit base64url share tokens (`/share/<shareId>`).
  - Toggle **Public Share** vs **Private (403 Blocked)**.
  - Choose **Preview & Download** vs **Preview Only (Download Disabled)**.
  - Regenerate share URLs to revoke old links immediately.
- **In-Browser Previews**: Native preview for PDFs, images (`JPG`, `JPEG`, `PNG`, `WEBP`, `GIF`), text/data (`TXT`, `CSV`, `MD`, `JSON`), and HTML5 audio/video (`MP4`, `WEBM`, `MP3`, `WAV`), plus direct download for Office documents (`DOC`, `DOCX`, `XLS`, `XLSX`, `PPT`, `PPTX`) and archives (`ZIP`, `RAR`, `7Z`).
- **Responsive Dashboard**: Overview metrics, Upload Files, All Files, Shared Files, Storage Usage breakdown, live search, category filters, and file details modal.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env.local` (see `.env.example`):
   ```env
   MONGODB_URI=your_mongodb_atlas_connection_string
   MONGODB_DB=fileshare_pro
   MAX_FILE_SIZE_MB=100
   STORAGE_QUOTA_MB=512
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build and run in production mode:
   ```bash
   npm run build
   npm start
   ```
