import React, { useEffect } from 'react';
import { Film, Play, Sparkles, User, X } from 'lucide-react';
import type { LibraryVideoItem } from '../types/media';
import { MediaTagBar } from './MediaBadges';

interface MovieSynopsisModalProps {
  movie: LibraryVideoItem | null;
  onClose: () => void;
  onPlay: (movie: LibraryVideoItem) => void;
}

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '2h 15m';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function MovieSynopsisModal({ movie, onClose, onPlay }: MovieSynopsisModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        onClose();
      } else if (e.key === 'Enter' && movie) {
        onPlay(movie);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movie, onClose, onPlay]);

  if (!movie) return null;

  const coverArt =
    movie.coverArtUrl ||
    movie.thumbnailDataUrl ||
    'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=800&auto=format&fit=crop';

  const backdrop =
    movie.backdropUrl ||
    coverArt;

  const synopsis =
    movie.synopsis ||
    `Experience high-definition cinematic playback of ${movie.title} with VERSIONORE's hardware-accelerated MediaCodec pipeline, real-time MEMC motion interpolation, and true 5.1-9.1 virtual surround audio bitstreaming.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#090912] shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cinematic Backdrop Header */}
        <div className="relative h-64 w-full overflow-hidden bg-black md:h-72">
          <img
            src={backdrop}
            alt={movie.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090912] via-[#090912]/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#090912] via-transparent to-[#090912]" />

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/70 text-zinc-300 hover:border-white hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body with Overlapping Poster */}
        <div className="relative z-10 -mt-32 flex flex-col gap-6 overflow-y-auto p-6 md:flex-row md:items-start md:p-8">
          {/* Movie Poster (Cover Art) */}
          <div className="group relative w-44 shrink-0 overflow-hidden rounded-xl border-2 border-white/20 bg-black shadow-2xl transition-transform hover:scale-[1.02] md:w-56">
            <img
              src={coverArt}
              alt={`${movie.title} Poster`}
              referrerPolicy="no-referrer"
              className="aspect-[2/3] w-full object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                type="button"
                onClick={() => onPlay(movie)}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg hover:bg-violet-500"
                aria-label="Play movie"
              >
                <Play className="ml-1 h-6 w-6" />
              </button>
            </div>
            {movie.contentRating && (
              <span className="absolute left-2.5 top-2.5 rounded border border-white/30 bg-black/80 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                {movie.contentRating}
              </span>
            )}
          </div>

          {/* Movie Details & Synopsis */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Title & Tagline */}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-bold tracking-tight text-white md:text-3xl">
                  {movie.title}
                </h2>
                {movie.releaseYear && (
                  <span className="font-mono text-sm font-semibold text-zinc-400">
                    ({movie.releaseYear})
                  </span>
                )}
              </div>
              {movie.tagline && (
                <p className="mt-1 font-sans text-xs italic tracking-wider text-sky-400">
                  "{movie.tagline}"
                </p>
              )}
            </div>

            {/* Quick Metadata Pill Strip */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-300">
              {movie.contentRating && (
                <span className="rounded border border-white/20 bg-white/10 px-2 py-0.5 font-mono font-bold text-zinc-200">
                  {movie.contentRating}
                </span>
              )}
              <span className="font-mono text-zinc-400">
                {formatDuration(movie.durationSec)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-zinc-400">{movie.folderName}</span>
              {movie.genres && movie.genres.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-zinc-300">{movie.genres.join(', ')}</span>
                </>
              )}
            </div>

            {/* Real Audio/Video Logo Tags */}
            <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="mb-2 text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
                MASTER CINEMA SPECIFICATIONS
              </p>
              <MediaTagBar video={movie} size="md" />
            </div>

            {/* Synopsis Section */}
            <div className="mt-4">
              <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold text-white">
                <Film className="h-4 w-4 text-sky-400" />
                <span>Synopsis</span>
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                {synopsis}
              </p>
            </div>

            {/* Director & Cast */}
            {(movie.director || (movie.cast && movie.cast.length > 0)) && (
              <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/10 pt-3 text-xs md:grid-cols-2">
                {movie.director && (
                  <div>
                    <span className="text-zinc-400">Director: </span>
                    <span className="font-medium text-white">{movie.director}</span>
                  </div>
                )}
                {movie.cast && movie.cast.length > 0 && (
                  <div className="md:col-span-2">
                    <span className="text-zinc-400">Starring: </span>
                    <span className="font-medium text-zinc-200">{movie.cast.join(', ')}</span>
                  </div>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlay(movie)}
                className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-violet-600 px-6 font-display text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-violet-500"
              >
                <Play className="h-4 w-4" />
                <span>Play Movie</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-12 items-center rounded-xl border border-white/15 bg-black/60 px-5 text-sm font-medium text-zinc-300 hover:border-white/30 hover:text-white"
              >
                Close (Esc)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
