import './globals.css';

export const metadata = {
  title: 'FileShare Pro — Personal Cloud File Sharing',
  description:
    'Upload, manage, preview, and securely share files across devices with Next.js and MongoDB Atlas.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
        {children}
      </body>
    </html>
  );
}
