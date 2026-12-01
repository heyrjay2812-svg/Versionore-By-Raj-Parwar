import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderTree } from 'lucide-react';
import {
  downloadAndroidProjectZip,
  getAndroidProjectFiles,
  type AndroidSourceFile,
} from '../utils/androidProjectFiles';

export function AndroidCodeView() {
  const files = useMemo(() => getAndroidProjectFiles(), []);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedPath, setSelectedPath] = useState<string>(
    files.find((f) => f.path.endsWith('MainActivity.kt'))?.path ?? files[0]?.path ?? ''
  );
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  const categories = ['All', 'Gradle & Manifest', 'Core & Data', 'Playback & Metadata', 'Motion AI', 'Compose UI', 'Docs & Resources'];

  const visibleFiles = useMemo(() => {
    if (selectedCategory === 'All') return files;
    return files.filter((f) => f.category === selectedCategory);
  }, [files, selectedCategory]);

  const activeFile: AndroidSourceFile | undefined =
    files.find((f) => f.path === selectedPath) ?? visibleFiles[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleExportZip = async () => {
    setExporting(true);
    try {
      await downloadAndroidProjectZip();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Native Android Kotlin & Jetpack Compose Project
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Complete <span className="font-mono text-zinc-200">com.versionore.player</span> Gradle project with Media3 ExoPlayer, Room, DataStore, WorkManager, Android TV Leanback UI, and RIFE MEMC interfaces.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportZip}
          disabled={exporting}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50 whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          <span>{exporting ? 'Packaging ZIP...' : `Export Android Studio ZIP (${files.length} files)`}</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#090910] p-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`h-9 rounded-lg px-3 text-xs font-medium whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-violet-600 text-white'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Explorer + Code Viewer */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <aside className="max-h-[620px] overflow-y-auto rounded-2xl border border-white/10 bg-[#07070d] p-3 lg:col-span-4">
          <div className="mb-2 flex items-center gap-2 px-2 py-1 text-xs font-semibold text-zinc-400">
            <FolderTree className="h-4 w-4 text-sky-400" />
            <span>/android ({visibleFiles.length})</span>
          </div>
          <div className="space-y-1">
            {visibleFiles.map((file) => {
              const active = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-mono text-xs transition-colors ${
                    active
                      ? 'bg-violet-600/25 text-white'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                  }`}
                >
                  <FileCode2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="flex max-h-[620px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#07070d] lg:col-span-8">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3">
            <span className="truncate font-mono text-xs font-medium text-sky-400">
              {activeFile?.path}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs font-medium text-zinc-200 hover:border-sky-400"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-zinc-200">
            <code>{activeFile?.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
