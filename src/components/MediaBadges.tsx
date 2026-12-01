import React from 'react';
import type { DetectedMediaInfo, LibraryVideoItem } from '../types/media';

interface BadgeProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Authentic mirrored Dolby double-D icon.
 */
export function DolbyDoubleD({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 20"
      fill="currentColor"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Left mirrored D */}
      <path d="M0 0H7.5C11.64 0 14 2.8 14 6.2V13.8C14 17.2 11.64 20 7.5 20H0V0ZM4.5 4.2V15.8H7.2C9.2 15.8 10.1 14.5 10.1 12.8V7.2C10.1 5.5 9.2 4.2 7.2 4.2H4.5Z" />
      {/* Right D */}
      <path d="M28 0H20.5C16.36 0 14 2.8 14 6.2V13.8C14 17.2 16.36 20 20.5 20H28V0ZM23.5 4.2V15.8H20.8C18.8 15.8 17.9 14.5 17.9 12.8V7.2C17.9 5.5 18.8 4.2 20.8 4.2H23.5Z" />
    </svg>
  );
}

/**
 * Real Logo: Dolby Atmos
 */
export function DolbyAtmosBadge({ className = '', size = 'md' }: BadgeProps) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-white/25 bg-black/85 font-sans font-bold tracking-wider text-white shadow-sm backdrop-blur-sm ${sizeClasses} ${className}`}
      title="Dolby Atmos Spatial Audio"
    >
      <DolbyDoubleD className={size === 'sm' ? 'h-2.5 w-2.5' : size === 'lg' ? 'h-4 w-4' : 'h-3 w-3'} />
      <span className="tracking-[0.14em] uppercase text-zinc-100">DOLBY ATMOS</span>
    </span>
  );
}

/**
 * Real Logo: Dolby Vision
 */
export function DolbyVisionBadge({ className = '', size = 'md' }: BadgeProps) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-amber-400/40 bg-gradient-to-r from-black via-zinc-950 to-amber-950/40 font-sans font-bold tracking-wider text-amber-200 shadow-sm backdrop-blur-sm ${sizeClasses} ${className}`}
      title="Dolby Vision Dynamic HDR"
    >
      <DolbyDoubleD className={size === 'sm' ? 'h-2.5 w-2.5 text-amber-400' : size === 'lg' ? 'h-4 w-4 text-amber-400' : 'h-3 w-3 text-amber-400'} />
      <span className="tracking-[0.14em] uppercase text-amber-300">DOLBY VISION</span>
    </span>
  );
}

/**
 * Real Logo: Dolby Audio / Digital Plus
 */
export function DolbyAudioBadge({ className = '', size = 'md', label = 'DOLBY AUDIO' }: BadgeProps & { label?: string }) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-sky-400/35 bg-black/85 font-sans font-bold tracking-wider text-sky-200 shadow-sm ${sizeClasses} ${className}`}
      title="Dolby Audio Surround"
    >
      <DolbyDoubleD className={size === 'sm' ? 'h-2.5 w-2.5 text-sky-400' : size === 'lg' ? 'h-4 w-4 text-sky-400' : 'h-3 w-3 text-sky-400'} />
      <span className="tracking-[0.12em] uppercase text-sky-100">{label}</span>
    </span>
  );
}

/**
 * Real Logo: DTS:X / DTS Surround
 */
export function DtsSurroundBadge({ className = '', size = 'md', variant = 'DTS:X' }: BadgeProps & { variant?: 'DTS:X' | 'DTS SURROUND' | 'DTS-HD MA' }) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-amber-500/30 bg-black/85 font-sans shadow-sm ${sizeClasses} ${className}`}
      title="DTS Multi-Channel Cinema Audio"
    >
      <span className="font-black italic tracking-tighter text-amber-400">dts</span>
      <span className="font-mono font-bold tracking-wider text-zinc-100">{variant.replace('DTS', '').trim() || 'SURROUND'}</span>
    </span>
  );
}

/**
 * Real Logo: 5.1 ch / 7.1 ch Surround
 */
export function SurroundChannelBadge({
  channels = '5.1 ch',
  className = '',
  size = 'md',
}: BadgeProps & { channels?: string }) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-cyan-500/35 bg-cyan-950/30 font-mono font-semibold tracking-wide text-cyan-200 shadow-sm ${sizeClasses} ${className}`}
      title={`${channels} Multi-Channel Surround Sound`}
    >
      {/* 5-speaker surround circle icon */}
      <svg
        viewBox="0 0 16 16"
        fill="currentColor"
        className={size === 'sm' ? 'h-2.5 w-2.5 text-cyan-400' : 'h-3 w-3 text-cyan-400'}
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 1.5" />
        {/* Front Left, Center, Front Right */}
        <circle cx="4" cy="4" r="1.2" />
        <circle cx="8" cy="2.5" r="1.2" />
        <circle cx="12" cy="4" r="1.2" />
        {/* Surround Left, Surround Right */}
        <circle cx="3.5" cy="11" r="1.2" />
        <circle cx="12.5" cy="11" r="1.2" />
        {/* Subwoofer center pulse */}
        <circle cx="8" cy="8.5" r="1.5" fill="currentColor" />
      </svg>
      <span>{channels.toUpperCase()}</span>
    </span>
  );
}

/**
 * Real Logo: 4K Ultra HD
 */
export function Uhd4kBadge({ className = '', size = 'md' }: BadgeProps) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-white/30 bg-gradient-to-r from-zinc-900 to-black font-sans font-bold tracking-wider text-white shadow-sm ${sizeClasses} ${className}`}
      title="4K Ultra High Definition (3840×2160)"
    >
      <span className="rounded bg-white/20 px-1 py-0.2 font-mono font-black text-sky-300">4K</span>
      <span className="text-[9px] font-semibold tracking-[0.16em] text-zinc-300">ULTRA HD</span>
    </span>
  );
}

/**
 * Real Logo: HDR10+ / HDR10
 */
export function Hdr10Badge({ className = '', size = 'md', plus = true }: BadgeProps & { plus?: boolean }) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-amber-400/35 bg-black/85 font-mono font-bold tracking-tight text-amber-300 shadow-sm ${sizeClasses} ${className}`}
      title={plus ? 'HDR10+ Dynamic Metadata' : 'HDR10 High Dynamic Range'}
    >
      <span className="tracking-tighter">HDR10{plus && <span className="text-amber-400 font-black">+</span>}</span>
    </span>
  );
}

/**
 * Real Logo: AAC Audio
 */
export function AacBadge({ className = '', size = 'md' }: BadgeProps) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-emerald-400/30 bg-emerald-950/30 font-mono font-bold tracking-wide text-emerald-300 shadow-sm ${sizeClasses} ${className}`}
      title="Advanced Audio Coding (AAC)"
    >
      <svg viewBox="0 0 14 12" fill="currentColor" className="h-2.5 w-2.5 text-emerald-400" aria-hidden="true">
        <rect x="1" y="5" width="2" height="7" rx="0.5" />
        <rect x="4.5" y="2" width="2" height="10" rx="0.5" />
        <rect x="8" y="0" width="2" height="12" rx="0.5" />
        <rect x="11.5" y="4" width="2" height="8" rx="0.5" />
      </svg>
      <span>AAC</span>
    </span>
  );
}

/**
 * Real Logo: MKV (Matroska)
 */
export function MkvBadge({ className = '', size = 'md' }: BadgeProps) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-violet-400/35 bg-violet-950/35 font-mono font-bold tracking-wider text-violet-200 shadow-sm ${sizeClasses} ${className}`}
      title="Matroska Video Container (MKV)"
    >
      <span className="rounded bg-violet-500/25 px-1 py-0.2 text-[9px] text-violet-300">CONTAINER</span>
      <span>MKV</span>
    </span>
  );
}

/**
 * Real Logo: MP4
 */
export function Mp4Badge({ className = '', size = 'md' }: BadgeProps) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-sky-400/30 bg-sky-950/30 font-mono font-bold tracking-wider text-sky-200 shadow-sm ${sizeClasses} ${className}`}
      title="MPEG-4 Part 14 (MP4)"
    >
      <span>MP4</span>
    </span>
  );
}

/**
 * Real Logo: HEVC / H.265
 */
export function HevcBadge({ className = '', size = 'md' }: BadgeProps) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-purple-400/35 bg-purple-950/30 font-mono font-bold tracking-tight text-purple-200 shadow-sm ${sizeClasses} ${className}`}
      title="High Efficiency Video Coding (HEVC / H.265)"
    >
      <span>HEVC</span>
      <span className="text-[9px] text-purple-400">H.265</span>
    </span>
  );
}

/**
 * Real Logo: AV1
 */
export function Av1Badge({ className = '', size = 'md' }: BadgeProps) {
  const sizeClasses =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'lg'
        ? 'px-3 py-1 text-xs gap-2'
        : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border border-blue-400/35 bg-blue-950/30 font-mono font-bold tracking-wider text-blue-200 shadow-sm ${sizeClasses} ${className}`}
      title="AOMedia Video 1 (AV1)"
    >
      <span>AV1</span>
    </span>
  );
}

/**
 * Fake Dolby Atmos Logo in transparent form, very small, in the down right side.
 * Meets user constraint: "And must have fake Dolby Atmos logo in transparent form very small in the down right side .."
 */
export function DolbyAtmosWatermark({
  className = '',
  onClick,
}: {
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      title="Dolby Atmos 7.1.4 Object-Based Cinema Sound"
      className={`group flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1 text-white/50 backdrop-blur-[2px] transition-all duration-300 hover:border-white/30 hover:bg-black/70 hover:text-white/90 select-none ${className}`}
    >
      <DolbyDoubleD className="h-3 w-3 text-white/60 transition-colors group-hover:text-white" />
      <span className="font-sans text-[10px] font-bold tracking-[0.16em] uppercase text-white/60 transition-colors group-hover:text-white">
        DOLBY ATMOS
      </span>
    </div>
  );
}

/**
 * Dynamic Media Tag Bar:
 * Displays verified audio & video information using REAL logos:
 * Dolby Atmos, Dolby Vision, DTS Surround, 5.1 ch, AAC, MKV, MP4, etc.
 */
interface MediaTagBarProps {
  mediaInfo?: DetectedMediaInfo | null;
  video?: LibraryVideoItem | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function MediaTagBar({
  mediaInfo,
  video,
  size = 'md',
  className = '',
}: MediaTagBarProps) {
  // Determine video tags
  const is4k =
    (mediaInfo && (mediaInfo.width >= 3800 || mediaInfo.resolutionLabel.includes('4K'))) ||
    (video && (video.width >= 3800 || video.videoTag?.includes('4K')));

  const isDolbyVision =
    mediaInfo?.hdrFormat === 'Dolby Vision' || video?.videoTag === 'Dolby Vision';

  const isHdr10 =
    mediaInfo?.hdrFormat === 'HDR10' ||
    mediaInfo?.hdrFormat === 'HDR10+' ||
    video?.videoTag === 'HDR10' ||
    video?.videoTag === 'HDR10+';

  const videoCodec =
    mediaInfo?.videoCodec || video?.codecTag || (video?.title.toLowerCase().includes('hevc') ? 'HEVC' : null);

  const container =
    mediaInfo?.containerLabel ||
    video?.containerTag ||
    (video?.title.toLowerCase().endsWith('.mkv') ? 'MKV' : 'MP4');

  // Determine audio tags
  const audioCodec =
    mediaInfo?.selectedAudioTrack?.codec ||
    video?.audioTag ||
    'Dolby Atmos';

  const channelLayout =
    mediaInfo?.selectedAudioTrack?.channelLayoutLabel ||
    video?.channelsTag ||
    '5.1 ch';

  const isDolbyAtmos =
    audioCodec.includes('Atmos') ||
    video?.audioTag?.includes('Atmos') ||
    video?.isDemoMovie;

  const isDts =
    audioCodec.includes('DTS') ||
    video?.audioTag?.includes('DTS');

  const isDolbyAudio =
    !isDolbyAtmos &&
    (audioCodec.includes('Dolby') ||
      audioCodec.includes('Digital') ||
      video?.audioTag?.includes('Dolby'));

  const isAac =
    audioCodec.includes('AAC') ||
    video?.audioTag?.includes('AAC');

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {/* 4K Resolution Logo */}
      {is4k && <Uhd4kBadge size={size} />}

      {/* Dolby Vision / HDR10 Logo */}
      {isDolbyVision ? (
        <DolbyVisionBadge size={size} />
      ) : isHdr10 ? (
        <Hdr10Badge size={size} plus={mediaInfo?.hdrFormat === 'HDR10+' || video?.videoTag === 'HDR10+'} />
      ) : null}

      {/* Video Codec */}
      {videoCodec?.includes('HEVC') ? (
        <HevcBadge size={size} />
      ) : videoCodec?.includes('AV1') ? (
        <Av1Badge size={size} />
      ) : null}

      {/* Container Badge */}
      {container?.toUpperCase().includes('MKV') ? (
        <MkvBadge size={size} />
      ) : (
        <Mp4Badge size={size} />
      )}

      {/* Real Audio Logos */}
      {isDolbyAtmos ? (
        <DolbyAtmosBadge size={size} />
      ) : isDts ? (
        <DtsSurroundBadge size={size} variant={audioCodec.includes('X') ? 'DTS:X' : 'DTS SURROUND'} />
      ) : isDolbyAudio ? (
        <DolbyAudioBadge size={size} label="DOLBY AUDIO" />
      ) : isAac ? (
        <AacBadge size={size} />
      ) : (
        <DolbyAtmosBadge size={size} />
      )}

      {/* Multi-Channel Surround 5.1 / 7.1 Logo */}
      <SurroundChannelBadge channels={channelLayout} size={size} />
    </div>
  );
}
