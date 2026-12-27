'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthScreen from './AuthScreen';

const WHAT_WE_DO = [
  {
    title: 'Private Personal Vault',
    desc: 'Every account gets an isolated workspace. Only you can view, manage, or delete the files in your dashboard.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
      />
    ),
  },
  {
    title: 'Unique Shareable URLs',
    desc: 'Each upload generates an unpredictable 128-bit link you can copy and share across any phone, tablet, or desktop browser.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
      />
    ),
  },
  {
    title: 'Instant Browser Previews',
    desc: 'Recipients can preview PDFs, images, text, CSV, JSON, audio, and video directly in the browser before downloading.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
      />
    ),
  },
  {
    title: 'Granular Access Permissions',
    desc: 'Switch any file between Preview & Download, Preview Only, or Private — or regenerate a fresh link to revoke old URLs.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75"
      />
    ),
  },
  {
    title: 'Live Multi-File Progress',
    desc: 'Drag and drop single or multiple files from your laptop with real-time byte-by-byte upload progress bars up to 100 MB per file.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"
      />
    ),
  },
  {
    title: 'Search, Filters & Insights',
    desc: 'Find files instantly by name or format, filter shared vs private files, and monitor your storage breakdown by file type.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
      />
    ),
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Create Your Vault & Upload',
    desc: 'Sign in to your private dashboard and drop PDFs, Office files, images, text files, or ZIP archives straight from your laptop.',
    tip: 'Supports batch uploads with live percentage progress.',
  },
  {
    step: '02',
    title: 'Choose Sharing Permissions',
    desc: 'Decide whether each file is Private, Preview Only (blocks direct downloads), or Full Share (preview + direct download).',
    tip: 'You can toggle access or regenerate a link anytime.',
  },
  {
    step: '03',
    title: 'Copy Link & Share Anywhere',
    desc: 'Send the generated URL via email, chat, or QR. Anyone with the link opens it directly in their browser — no account needed.',
    tip: 'Private files automatically block public requests with 403.',
  },
];

const SUPPORTED_FORMATS = [
  { group: 'Documents', items: ['PDF', 'DOC', 'DOCX'], badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  { group: 'Images', items: ['JPG', 'JPEG', 'PNG', 'WEBP', 'GIF'], badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  { group: 'Spreadsheets', items: ['XLS', 'XLSX', 'CSV'], badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { group: 'Presentations', items: ['PPT', 'PPTX'], badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  { group: 'Text & Data', items: ['TXT', 'MD', 'JSON'], badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  { group: 'Archives & Media', items: ['ZIP', 'RAR', '7Z', 'MP4', 'MP3'], badge: 'bg-violet-50 text-violet-700 border-violet-200' },
];

export default function LandingPage({ initialUser = null }) {
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
  const [authModalMode, setAuthModalMode] = useState(null); // null | 'login' | 'register'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openAuth = (mode) => {
    setMobileMenuOpen(false);
    if (user) {
      router.push('/dashboard');
      return;
    }
    setAuthModalMode(mode);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7.5 7.5h-.75A2.25 2.25 0 004.5 9.75v7.5a2.25 2.25 0 002.25 2.25h7.5a2.25 2.25 0 002.25-2.25v-7.5a2.25 2.25 0 00-2.25-2.25h-.75m0-3l-3-3m0 0l-3 3m3-3v11.25"
                />
              </svg>
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">FileShare Pro</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#what-we-do" className="hover:text-slate-900 transition-colors">
              What We Do
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors">
              How It Works
            </a>
            <a href="#security" className="hover:text-slate-900 transition-colors">
              Security
            </a>
            <a href="#formats" className="hover:text-slate-900 transition-colors">
              Formats
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
              >
                Open Dashboard &rarr;
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuth('login')}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('register')}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                >
                  Get Started Free
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              )}
            </svg>
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
              <a href="#what-we-do" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                What We Do
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                How It Works
              </a>
              <a href="#security" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Security
              </a>
              <a href="#formats" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Supported Formats
              </a>
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              {user ? (
                <Link
                  href="/dashboard"
                  className="w-full text-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openAuth('login')}
                    className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuth('register')}
                    className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    Get Started Free
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white pt-14 pb-20 sm:pt-20 sm:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                Personal Cloud File Sharing &amp; Instant Previews
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Upload once. Share anywhere with{' '}
                <span className="text-indigo-600">complete control.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                FileShare Pro gives you a 5 TB personal cloud vault for your files and a{' '}
                <strong>Live Shareable Notepad</strong>. Generate secure URLs in one click, let
                anyone preview or collaborate live in the browser, and lock links whenever you want.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                {user ? (
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all"
                  >
                    Go to My Dashboard &rarr;
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAuth('register')}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 transition-all"
                  >
                    Start Sharing Free &rarr;
                  </button>
                )}

                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  See How It Works
                </a>
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 font-medium">
                <span>&bull; 5 TB storage per user</span>
                <span>&bull; Live collaborative notepad</span>
                <span>&bull; Private per-user dashboard</span>
              </div>
            </div>

            {/* Classy Visual Product Showcase */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-200/70 overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50/70">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    fileshare.pro/dashboard
                  </span>
                  <span className="text-[11px] font-semibold text-indigo-600">My Vault</span>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                      <p className="text-[11px] text-slate-500">My Files</p>
                      <p className="text-lg font-bold text-slate-900 mt-0.5">24</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                      <p className="text-[11px] text-slate-500">Shared Links</p>
                      <p className="text-lg font-bold text-emerald-600 mt-0.5">16</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                      <p className="text-[11px] text-slate-500">Storage</p>
                      <p className="text-lg font-bold text-indigo-600 mt-0.5">142 MB</p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 bg-white">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          Annual-Budget-2026.pdf
                        </p>
                        <p className="text-[11px] text-slate-500">4.8 MB &middot; Preview &amp; Download</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                        Shared Link Ready
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 bg-white">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          Client-Proposal-Deck.pptx
                        </p>
                        <p className="text-[11px] text-slate-500">12.4 MB &middot; View-Only Mode</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                        Preview Only
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 bg-slate-50/60">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          Tax-Archive-Backup.zip
                        </p>
                        <p className="text-[11px] text-slate-500">38.1 MB &middot; Locked</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-slate-200/80 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                        Private
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-indigo-50/80 border border-indigo-100 px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[11px] font-mono text-indigo-800 truncate">
                      https://your-app/share/k9R3xQ7m...
                    </span>
                    <span className="shrink-0 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                      Copy URL
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Do Section */}
      <section id="what-we-do" className="py-20 bg-slate-50/80 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              What We Do
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Everything you need for fast, private file sharing
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Built as a clean personal cloud vault — upload files from your laptop, organize
              them effortlessly, and control exactly how others access each link.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHAT_WE_DO.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    {item.icon}
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Step-by-Step Guide */}
      <section id="how-it-works" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              From your laptop to any device in three steps
            </h2>
            <p className="mt-3 text-base text-slate-600">
              A straightforward workflow designed for everyday documents, presentations, media, and
              archives.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 lg:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200 bg-slate-50/50 p-7 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-flex items-center justify-center rounded-xl bg-indigo-600 text-white text-xs font-bold px-3 py-1.5">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-200/80 text-xs font-medium text-indigo-700">
                  Tip: {item.tip}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Permission Guide */}
          <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-900 text-white p-6 sm:p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Full Share
                </p>
                <p className="mt-1.5 text-sm font-semibold">Preview &amp; Direct Download</p>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  Best for teammates or clients who need to view the file online and save a copy.
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Preview Only
                </p>
                <p className="mt-1.5 text-sm font-semibold">Browser View, No Download</p>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  Visitors can read PDFs or view images in the browser while direct file downloads
                  are blocked.
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Private Mode
                </p>
                <p className="mt-1.5 text-sm font-semibold">Disabled Public Link</p>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  File stays safely in your personal dashboard; anyone visiting the URL gets Access
                  Denied.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Security & Supported Formats */}
      <section id="security" className="py-20 bg-slate-50/80 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          <div className="space-y-5">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Built-In Security
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Protected from upload to download
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              FileShare Pro validates extensions, MIME types, and binary file headers before saving
              bytes, blocks dangerous executable scripts, and isolates every user&apos;s dashboard
              behind signed HttpOnly sessions.
            </p>

            <ul className="space-y-3 pt-2 text-sm text-slate-700">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold shrink-0">
                  &#10003;
                </span>
                <span>
                  <strong>Owner-Only Dashboard:</strong> Other users never appear in your file list
                  or storage stats.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold shrink-0">
                  &#10003;
                </span>
                <span>
                  <strong>Unpredictable Share Tokens:</strong> 128-bit cryptographic share IDs that
                  can be rotated anytime.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold shrink-0">
                  &#10003;
                </span>
                <span>
                  <strong>Safe Streaming Headers:</strong> Sanitizes filenames against path
                  traversal and enforces <code className="text-xs bg-slate-200 px-1.5 py-0.5 rounded">nosniff</code>.
                </span>
              </li>
            </ul>
          </div>

          <div id="formats" className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Supported File Formats</h3>
            <p className="text-xs text-slate-500 mt-1">
              Upload documents, spreadsheets, slides, images, text, archives, and media up to 100
              MB per file.
            </p>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {SUPPORTED_FORMATS.map((cat) => (
                <div
                  key={cat.group}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                >
                  <p className="text-xs font-semibold text-slate-800 mb-2">{cat.group}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {cat.items.map((ext) => (
                      <span
                        key={ext}
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${cat.badge}`}
                      >
                        .{ext}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-6 py-12 sm:px-12 text-center text-white shadow-xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Ready to organize and share your files?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-indigo-100 max-w-xl mx-auto">
              Create your private account in seconds and start generating secure share links from
              your browser.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {user ? (
                <Link
                  href="/dashboard"
                  className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50 transition-colors"
                >
                  Open My Dashboard &rarr;
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openAuth('register')}
                    className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50 transition-colors"
                  >
                    Create Free Account
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuth('login')}
                    className="rounded-xl border border-indigo-400 bg-indigo-600/40 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500/50 transition-colors"
                  >
                    Sign In
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-slate-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-medium text-slate-700">
            FileShare Pro &mdash; Personal Cloud File Sharing
          </p>
          <div className="flex items-center gap-6">
            <a href="#what-we-do" className="hover:text-slate-800">
              What We Do
            </a>
            <a href="#how-it-works" className="hover:text-slate-800">
              How It Works
            </a>
            <a href="#security" className="hover:text-slate-800">
              Security
            </a>
            <Link href="/dashboard" className="font-semibold text-indigo-600 hover:text-indigo-800">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      {authModalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={() => setAuthModalMode(null)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            <AuthScreen
              initialMode={authModalMode}
              isModal
              onClose={() => setAuthModalMode(null)}
              onAuthenticated={(loggedInUser) => {
                setUser(loggedInUser);
                setAuthModalMode(null);
                router.push('/dashboard');
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
