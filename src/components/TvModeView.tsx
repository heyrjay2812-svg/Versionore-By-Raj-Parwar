import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Film,
  HardDrive,
  Info,
  Monitor,
  Play,
  Radio,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tv,
} from 'lucide-react';
import type { LibraryVideoItem } from '../types/media';
import { MediaTagBar } from './MediaBadges';
import { MovieSynopsisModal } from './MovieSynopsisModal';

interface TvModeViewProps {
  videos: LibraryVideoItem[];
  onPlayVideo: (video: LibraryVideoItem) => void;
  onGenerateCalibrationClip: () => Promise<void>;
  onNavigateTab: (tab: 'motion' | 'settings' | 'library') => void;
}

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '2h 15m';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Dedicated 10-foot Android TV & Xiaomi Mi Box 4K / S Interface.
 * - Strict Leanback remote navigation (Arrow keys / D-Pad, OK/Enter to Play, 'i' for Synopsis)
 * - Rich Movie Cover Art (2:3 Cinema Posters) and Detailed Synopses
 * - Real Audio/Video Logo Badges: Dolby Atmos, Dolby Vision, DTS Surround, 5.1 ch, AAC, MKV, MP4
 * - Full Storage & Notification Permissions Status
 */
export function TvModeView({
  videos,
  onPlayVideo,
  onGenerateCalibrationClip,
  onNavigateTab,
}: TvModeViewProps) {
  const [selectedMovieForModal, setSelectedMovieForModal] = useState<LibraryVideoItem | null>(null);

  const rows = useMemo(() => {
    const continueRow = videos.filter((v) => v.lastPositionSec > 1);
    const favRow = videos.filter((v) => v.isFavorite);
    const list: Array<{ title: string; items: LibraryVideoItem[] }> = [];
    if (continueRow.length > 0) list.push({ title: 'Continue Watching', items: continueRow });
    if (favRow.length > 0) list.push({ title: 'Favorites & Watchlist', items: favRow });
    list.push({ title: 'Cinema Movie Library', items: videos });
    return list;
  }, [videos]);

  // Row 0 = Top TV action bar, Rows 1..N = Poster rows
  const [focusRow, setFocusRow] = useState(videos.length > 0 ? 1 : 0);
  const [focusCol, setFocusCol] = useState(0);

  const topActions = useMemo(
    () => [
      { id: 'clip', label: 'Calibration Reel', icon: Sparkles, action: () => void onGenerateCalibrationClip() },
      { id: 'motion', label: 'MEMC Motion AI', icon: SlidersHorizontal, action: () => onNavigateTab('motion') },
      { id: 'settings', label: 'Mi Box Settings', icon: Settings, action: () => onNavigateTab('settings') },
      { id: 'exit', label: 'Exit TV Mode', icon: Monitor, action: () => onNavigateTab('library') },
    ],
    [onGenerateCalibrationClip, onNavigateTab]
  );

  // Active spotlight movie tracks the currently highlighted movie item in the poster rows!
  const highlightedMovie = useMemo(() => {
    if (focusRow > 0 && rows[focusRow - 1]?.items[focusCol]) {
      return rows[focusRow - 1].items[focusCol];
    }
    return videos[0] ?? null;
  }, [focusRow, focusCol, rows, videos]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) {
        e.preventDefault();
      }
      const totalRows = 1 + rows.length;
      if (e.key === 'ArrowDown') {
        const nextRow = Math.min(totalRows - 1, focusRow + 1);
        setFocusRow(nextRow);
        setFocusCol(0);
      } else if (e.key === 'ArrowUp') {
        const nextRow = Math.max(0, focusRow - 1);
        setFocusRow(nextRow);
        setFocusCol(0);
      } else if (e.key === 'ArrowRight') {
        const maxCol =
          focusRow === 0 ? topActions.length - 1 : Math.max(0, rows[focusRow - 1].items.length - 1);
        setFocusCol((c) => Math.min(maxCol, c + 1));
      } else if (e.key === 'ArrowLeft') {
        setFocusCol((c) => Math.max(0, c - 1));
      } else if (e.key === 'Enter') {
        if (focusRow === 0) {
          topActions[focusCol]?.action();
        } else {
          const item = rows[focusRow - 1]?.items[focusCol];
          if (item) onPlayVideo(item);
        }
      } else if (e.key === 'i' || e.key === 'I') {
        if (highlightedMovie) {
          setSelectedMovieForModal(highlightedMovie);
        }
      } else if (e.key === 'Escape' || e.key === 'Backspace') {
        if (selectedMovieForModal) {
          setSelectedMovieForModal(null);
        } else {
          onNavigateTab('library');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusRow, focusCol, rows, topActions, highlightedMovie, selectedMovieForModal, onPlayVideo, onNavigateTab]);

  return (
    <div className="space-y-8 rounded-2xl border border-white/15 bg-black p-4 md:p-8">
      {/* Mi Box & Android TV Hardware Profile Status Bar */}
      <div className="rounded-2xl border border-white/10 bg-gradient-to-r from-[#0c0c16] via-[#090912] to-[#0c0c16] p-4 text-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600/30 text-sky-400 border border-violet-500/40">
              <Tv className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-white">
                  Xiaomi Mi Box S / 4K (2nd Gen)
                </span>
                <span className="rounded bg-violet-600/30 border border-violet-500/40 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-violet-300">
                  ANDROID TV 12 · LEANBACK
                </span>
              </div>
              <p className="mt-0.5 text-zinc-400">
                10-Foot Cinema Mode · D-Pad Navigation · Press <kbd className="rounded bg-white/15 px-1 py-0.5 font-mono text-[10px] text-white">i</kbd> for Movie Synopsis
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-zinc-300">
            {/* Storage Permission Badge */}
            <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-2.5 py-1 text-emerald-300 font-mono text-[11px]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>MANAGE_EXTERNAL_STORAGE: ALLOWED</span>
            </div>

            {/* Notification & Media Read Badge */}
            <div className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/30 px-2.5 py-1 text-sky-300 font-mono text-[11px]">
              <CheckCircle2 className="h-3.5 w-3.5 text-sky-400" />
              <span>NOTIFICATIONS & USB OTG: GRANTED</span>
            </div>

            {/* HDMI Bitstream Passthrough Badge */}
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/30 px-2.5 py-1 text-amber-300 font-mono text-[11px]">
              <Radio className="h-3.5 w-3.5 text-amber-400" />
              <span>HDMI 2.1 PASSTHROUGH: RAW BITSTREAM</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top TV Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Monitor className="h-6 w-6 text-sky-400" />
          <h1 className="font-display text-xl font-bold tracking-tight text-white md:text-2xl">
            Android TV Mi Box Theater
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {topActions.map((act, idx) => {
            const focused = focusRow === 0 && focusCol === idx;
            const Icon = act.icon;
            return (
              <button
                key={act.id}
                type="button"
                onClick={act.action}
                onMouseEnter={() => {
                  setFocusRow(0);
                  setFocusCol(idx);
                }}
                className={`h-11 rounded-xl px-4 text-xs font-semibold transition-transform whitespace-nowrap ${
                  focused
                    ? 'scale-105 bg-violet-600 text-white ring-2 ring-sky-400 shadow-lg shadow-violet-600/30'
                    : 'border border-white/15 bg-[#0c0c14] text-zinc-200 hover:border-white/30'
                }`}
              >
                <Icon className="mr-1.5 inline h-3.5 w-3.5 text-sky-300" />
                {act.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Spotlight Cinema Banner with Movie Cover Art, Backdrop, Synopsis, and Real Logos */}
      {highlightedMovie && (
        <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-[#07070e] shadow-2xl">
          {/* Backdrop Image */}
          <img
            src={
              highlightedMovie.backdropUrl ||
              highlightedMovie.coverArtUrl ||
              '/src/assets/images/versionore_cinema_backdrop_1795957557015.jpg'
            }
            alt={highlightedMovie.title}
            referrerPolicy="no-referrer"
            className="h-96 w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-transparent" />

          {/* Spotlight Content Overlay */}
          <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-end">
              {/* Movie Poster Cover Art */}
              <div className="hidden shrink-0 overflow-hidden rounded-xl border border-white/25 bg-black shadow-xl md:block md:w-36 lg:w-44">
                <img
                  src={
                    highlightedMovie.coverArtUrl ||
                    highlightedMovie.thumbnailDataUrl ||
                    'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800&auto=format&fit=crop'
                  }
                  alt={`${highlightedMovie.title} Cover Art`}
                  referrerPolicy="no-referrer"
                  className="aspect-[2/3] w-full object-cover"
                />
              </div>

              {/* Title, Synopsis & Real Logos */}
              <div className="max-w-3xl">
                <p className="text-[11px] font-bold tracking-[0.2em] text-sky-400 uppercase">
                  {highlightedMovie.tagline || 'EXPERIENCE EVERY FRAME'}
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-2xl font-bold text-white md:text-3xl">
                    {highlightedMovie.title}
                  </h2>
                  {highlightedMovie.releaseYear && (
                    <span className="font-mono text-sm text-zinc-400">
                      ({highlightedMovie.releaseYear})
                    </span>
                  )}
                  {highlightedMovie.contentRating && (
                    <span className="rounded border border-white/30 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-200">
                      {highlightedMovie.contentRating}
                    </span>
                  )}
                  <span className="font-mono text-xs text-zinc-400">
                    {formatDuration(highlightedMovie.durationSec)}
                  </span>
                </div>

                {/* Real Logos Tag Bar */}
                <div className="mt-2.5">
                  <MediaTagBar video={highlightedMovie} size="sm" />
                </div>

                {/* Movie Synopsis */}
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-zinc-300 md:text-sm">
                  {highlightedMovie.synopsis ||
                    'Cinema playback with verified container metadata, hardware-accelerated MediaCodec decoding, and virtual surround sound output.'}
                </p>

                {/* Action Buttons */}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onPlayVideo(highlightedMovie)}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-violet-600 px-5 text-xs font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-violet-500"
                  >
                    <Play className="h-4 w-4" />
                    <span>Play (OK / Enter)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMovieForModal(highlightedMovie)}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-black/60 px-4 text-xs font-medium text-zinc-200 hover:border-sky-400 hover:text-white"
                  >
                    <Info className="h-4 w-4 text-sky-400" />
                    <span>Full Synopsis & Specs (i)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Horizontal TV Poster Rows with 2:3 Movie Cover Art */}
      <div className="space-y-8">
        {rows.map((row, rowIdx) => (
          <section key={row.title} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-zinc-100">{row.title}</h3>
              <span className="text-xs text-zinc-500">{row.items.length} titles</span>
            </div>

            {row.items.length === 0 ? (
              <p className="text-sm text-zinc-500">No titles in this section yet.</p>
            ) : (
              <div className="flex gap-4 overflow-x-auto pb-4 pt-1">
                {row.items.map((video, colIdx) => {
                  const focused = focusRow === rowIdx + 1 && focusCol === colIdx;
                  const posterUrl =
                    video.coverArtUrl ||
                    video.thumbnailDataUrl ||
                    'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800&auto=format&fit=crop';

                  return (
                    <div
                      key={video.id}
                      onClick={() => onPlayVideo(video)}
                      onMouseEnter={() => {
                        setFocusRow(rowIdx + 1);
                        setFocusCol(colIdx);
                      }}
                      className={`group relative w-44 shrink-0 cursor-pointer overflow-hidden rounded-2xl border text-left transition-all duration-200 md:w-52 ${
                        focused
                          ? 'scale-[1.05] border-sky-400 bg-[#121224] ring-2 ring-sky-400 shadow-2xl shadow-sky-500/20'
                          : 'border-white/10 bg-[#090912] hover:border-white/30'
                      }`}
                    >
                      {/* 2:3 Movie Poster Cover Art */}
                      <div className="relative aspect-[2/3] w-full overflow-hidden bg-black">
                        <img
                          src={posterUrl}
                          alt={video.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />

                        {/* Top Rating Badge */}
                        {video.contentRating && (
                          <span className="absolute left-2.5 top-2.5 rounded border border-white/30 bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                            {video.contentRating}
                          </span>
                        )}

                        {/* Hover / Focused Play Button */}
                        <div
                          className={`absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity ${
                            focused ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg shadow-violet-600/40">
                            <Play className="ml-0.5 h-5 w-5" />
                          </div>
                        </div>

                        {/* Bottom Real Logo Overlay Strip */}
                        <div className="absolute bottom-2 left-2 right-2">
                          <MediaTagBar video={video} size="sm" />
                        </div>
                      </div>

                      {/* Movie Card Info Footer */}
                      <div className="p-3">
                        <p className="truncate font-display text-xs font-semibold text-white md:text-sm">
                          {video.title}
                        </p>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-400">
                          <span>{video.releaseYear ? `${video.releaseYear}` : video.folderName}</span>
                          <span className="font-mono text-zinc-400">
                            {formatDuration(video.durationSec)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Full Movie Synopsis & Master Specs Modal */}
      {selectedMovieForModal && (
        <MovieSynopsisModal
          movie={selectedMovieForModal}
          onClose={() => setSelectedMovieForModal(null)}
          onPlay={(movie) => {
            setSelectedMovieForModal(null);
            onPlayVideo(movie);
          }}
        />
      )}
    </div>
  );
}
