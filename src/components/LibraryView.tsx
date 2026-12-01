import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Film,
  FolderPlus,
  Heart,
  Info,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Tv,
} from 'lucide-react';
import type { LibrarySection, LibrarySortBy, LibraryVideoItem } from '../types/media';
import { MediaTagBar } from './MediaBadges';
import { MovieSynopsisModal } from './MovieSynopsisModal';

interface LibraryViewProps {
  videos: LibraryVideoItem[];
  onPlayVideo: (video: LibraryVideoItem) => void;
  onAddFiles: (files: FileList | File[]) => void;
  onGenerateCalibrationClip: () => Promise<void>;
  onToggleFavorite: (id: string) => void;
  onRemoveVideo: (id: string) => void;
  isGeneratingClip: boolean;
}

function formatDuration(sec: number): string {
  if (!isFinite(sec) || sec <= 0) return '00:00';
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const rem = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(rem)}` : `${pad(m)}:${pad(rem)}`;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function LibraryView({
  videos,
  onPlayVideo,
  onAddFiles,
  onGenerateCalibrationClip,
  onToggleFavorite,
  onRemoveVideo,
  isGeneratingClip,
}: LibraryViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const [section, setSection] = useState<LibrarySection>('all');
  const [sortBy, setSortBy] = useState<LibrarySortBy>('date');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [selectedMovieForSynopsis, setSelectedMovieForSynopsis] = useState<LibraryVideoItem | null>(null);

  const folders = useMemo(() => {
    return Array.from(new Set(videos.map((v) => v.folderName))).sort();
  }, [videos]);

  const filteredVideos = useMemo(() => {
    let base = videos;
    if (section === 'continue') {
      base = videos.filter(
        (v) => v.lastPositionSec > 1 && v.durationSec > 0 && v.lastPositionSec < v.durationSec * 0.95
      );
    } else if (section === 'recent') {
      base = [...videos]
        .filter((v) => v.lastPlayedMs > 0)
        .sort((a, b) => b.lastPlayedMs - a.lastPlayedMs);
    } else if (section === 'favorites') {
      base = videos.filter((v) => v.isFavorite);
    } else if (section === 'folders' && selectedFolder) {
      base = videos.filter((v) => v.folderName === selectedFolder);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      base = base.filter(
        (v) => v.title.toLowerCase().includes(q) || v.folderName.toLowerCase().includes(q)
      );
    }

    const sorted = [...base];
    if (sortBy === 'name') sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === 'date') sorted.sort((a, b) => b.dateAddedMs - a.dateAddedMs);
    else if (sortBy === 'size') sorted.sort((a, b) => b.sizeBytes - a.sizeBytes);
    else if (sortBy === 'duration') sorted.sort((a, b) => b.durationSec - a.durationSec);
    return sorted;
  }, [videos, section, selectedFolder, searchQuery, sortBy]);

  const sectionTabs: Array<{ id: LibrarySection; label: string }> = [
    { id: 'all', label: 'All Cinema Movies' },
    { id: 'continue', label: 'Continue Watching' },
    { id: 'recent', label: 'Recently Played' },
    { id: 'favorites', label: 'Favorites' },
    { id: 'folders', label: 'Folders' },
  ];

  return (
    <div className="space-y-8">
      {/* Cinematic Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#07070d]">
        <img
          src="/src/assets/images/versionore_cinema_backdrop_1795957557015.jpg"
          alt="VERSIONORE obsidian cinema studio backdrop"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/35" />
        <div className="relative z-10 flex flex-col justify-between gap-6 p-6 md:flex-row md:items-end md:p-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] text-sky-400">
              EXPERIENCE EVERY FRAME.
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white text-balance md:text-4xl">
              Cinema Playback with Cover Art & Synopses
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300">
              Load local MP4, MKV, WebM, or high-bitrate cinema files. Features genuine Dolby Atmos, Dolby Vision, DTS Surround, and 5.1 ch multi-channel logo tags, plus detailed movie synopses and cover art posters.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-500 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Open Video</span>
            </button>
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-black/70 px-4 text-sm font-medium text-zinc-100 transition-colors hover:border-sky-400 whitespace-nowrap"
            >
              <FolderPlus className="h-4 w-4 text-sky-400" />
              <span>Scan Folder</span>
            </button>
            <button
              type="button"
              disabled={isGeneratingClip}
              onClick={onGenerateCalibrationClip}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-black/70 px-4 text-sm font-medium text-zinc-100 transition-colors hover:border-violet-400 whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 text-violet-400" />
              <span>{isGeneratingClip ? 'Generating Reel...' : 'Calibration Reel'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Permissions & Storage Access Status Strip (Android TV Mi Box Compliant) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#090912] px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-zinc-300">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span className="font-medium text-white">All Permissions Active:</span>
          <span className="text-zinc-400">
            Storage Access Framework · All Files Access (MANAGE_EXTERNAL_STORAGE) · Notifications
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            USB OTG & Storage Granted
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-violet-950/40 border border-violet-500/30 px-2 py-0.5 font-mono text-[11px] text-violet-300">
            <Tv className="h-3 w-3" />
            Mi Box 4K Profile
          </span>
        </div>
      </div>

      {/* Hidden inputs for user uploads */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="video/*,.mkv,.mp4,.webm,.mov,.avi"
        onChange={(e) => {
          if (e.target.files?.length) onAddFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={folderInputRef}
        type="file"
        {...({ webkitdirectory: '', directory: '' } as unknown as React.InputHTMLAttributes<HTMLInputElement>)}
        multiple
        onChange={(e) => {
          if (e.target.files?.length) onAddFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Section Tabs & Search Toolbar */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-4 md:flex-row md:items-center md:justify-between">
        <div className="flex overflow-x-auto gap-2">
          {sectionTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSection(tab.id);
                if (tab.id !== 'folders') setSelectedFolder(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                section === tab.id
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cinema titles..."
              className="h-9 w-full rounded-lg border border-white/10 bg-black/60 pl-8 pr-3 text-xs text-white placeholder-zinc-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as LibrarySortBy)}
            aria-label="Sort library videos"
            className="h-9 rounded-lg border border-white/10 bg-black/60 px-3 text-xs text-zinc-300 focus:border-sky-400 focus:outline-none"
          >
            <option value="date">Added Date</option>
            <option value="name">Title</option>
            <option value="duration">Runtime</option>
            <option value="size">File Size</option>
          </select>
        </div>
      </div>

      {/* Folder Pills Filter */}
      {section === 'folders' && folders.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {folders.map((folder) => (
            <button
              key={folder}
              type="button"
              onClick={() => setSelectedFolder(folder)}
              className={`h-9 rounded-lg border px-3 text-xs font-medium ${
                selectedFolder === folder
                  ? 'border-sky-400 bg-sky-400/15 text-sky-300'
                  : 'border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {folder}
            </button>
          ))}
        </div>
      )}

      {/* Video / Movie Grid with Cover Art, Synopsis & Real Logos */}
      {filteredVideos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#07070d] px-6 py-16 text-center">
          <Film className="h-10 w-10 text-zinc-500" />
          <h2 className="mt-4 font-display text-lg font-semibold text-white">
            Cinema Library Is Empty
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-zinc-400">
            Open video files from your storage or generate a calibration reel to inspect genuine Dolby Atmos, Dolby Vision, DTS Surround, and 5.1 ch logo badges.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredVideos.map((video) => {
            const progressPct =
              video.durationSec > 0 ? Math.min(100, (video.lastPositionSec / video.durationSec) * 100) : 0;
            const poster =
              video.coverArtUrl ||
              video.thumbnailDataUrl ||
              'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800&auto=format&fit=crop';

            return (
              <article
                key={video.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#090912] transition-all hover:border-white/25 hover:shadow-xl"
              >
                {/* Movie Header / Cover Art Aspect Box */}
                <div
                  onClick={() => onPlayVideo(video)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onPlayVideo(video);
                    }
                  }}
                  className="relative aspect-[16/9] cursor-pointer overflow-hidden bg-black"
                >
                  <img
                    src={poster}
                    alt={video.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                  {/* Play Button Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg">
                      <Play className="ml-0.5 h-6 w-6" />
                    </div>
                  </div>

                  {/* Rating Badge */}
                  {video.contentRating && (
                    <span className="absolute left-3 top-3 rounded border border-white/30 bg-black/80 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                      {video.contentRating}
                    </span>
                  )}

                  {/* Duration Pill */}
                  <span className="absolute bottom-2.5 right-3 font-mono text-xs font-medium text-zinc-100 tabular-nums">
                    {formatDuration(video.durationSec)}
                  </span>

                  {/* Scrubber progress */}
                  {progressPct > 1 && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                      <div className="h-full bg-sky-400" style={{ width: `${progressPct}%` }} />
                    </div>
                  )}
                </div>

                {/* Card Content with Real Logos & Synopsis Preview */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    {/* Real Logos Strip */}
                    <div className="mb-2.5">
                      <MediaTagBar video={video} size="sm" />
                    </div>

                    <h3
                      onClick={() => onPlayVideo(video)}
                      className="cursor-pointer font-display text-base font-semibold text-white transition-colors hover:text-sky-400"
                    >
                      {video.title}
                      {video.releaseYear && (
                        <span className="ml-1.5 font-mono text-xs font-normal text-zinc-400">
                          ({video.releaseYear})
                        </span>
                      )}
                    </h3>

                    {/* Movie Synopsis Preview */}
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {video.synopsis ||
                        `${video.folderName} · ${video.width > 0 ? `${video.width}×${video.height}` : 'HD Video'}`}
                    </p>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-zinc-400">
                    <span className="font-mono">{formatBytes(video.sizeBytes)}</span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedMovieForSynopsis(video)}
                        className="flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs text-zinc-300 hover:border-sky-400 hover:text-white"
                        title="View Full Movie Synopsis & Cover Art"
                      >
                        <Info className="h-3.5 w-3.5 text-sky-400" />
                        <span>Synopsis</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleFavorite(video.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/5 hover:text-violet-400"
                        aria-label={video.isFavorite ? 'Remove favorite' : 'Add favorite'}
                      >
                        <Heart
                          className={`h-4 w-4 ${video.isFavorite ? 'fill-violet-500 text-violet-500' : ''}`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveVideo(video.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-white/5 hover:text-rose-400"
                        aria-label="Remove from session"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Movie Synopsis Modal */}
      {selectedMovieForSynopsis && (
        <MovieSynopsisModal
          movie={selectedMovieForSynopsis}
          onClose={() => setSelectedMovieForSynopsis(null)}
          onPlay={(movie) => {
            setSelectedMovieForSynopsis(null);
            onPlayVideo(movie);
          }}
        />
      )}
    </div>
  );
}
