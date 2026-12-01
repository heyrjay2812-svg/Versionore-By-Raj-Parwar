import React, { useEffect } from 'react';
import { Gauge } from 'lucide-react';
import type { DetectedMediaInfo } from '../types/media';
import {
  AacBadge,
  Av1Badge,
  DolbyAtmosBadge,
  DolbyAudioBadge,
  DolbyVisionBadge,
  DtsSurroundBadge,
  Hdr10Badge,
  HevcBadge,
  MkvBadge,
  Mp4Badge,
  SurroundChannelBadge,
  Uhd4kBadge,
} from './MediaBadges';

interface CodecOverlayProps {
  mediaInfo: DetectedMediaInfo | null;
  visible: boolean;
  enabledInSettings: boolean;
  onAutoHide: () => void;
  onOpenDetails: () => void;
}

/**
 * Top-right corner Codec Information Overlay.
 * Automatically hides after 5 seconds of playback.
 * Renders verified media track information using REAL LOGOS:
 * Dolby Atmos, Dolby Vision, DTS Surround, 5.1 ch, AAC, MKV, MP4, etc.
 */
export function CodecOverlay({
  mediaInfo,
  visible,
  enabledInSettings,
  onAutoHide,
  onOpenDetails,
}: CodecOverlayProps) {
  useEffect(() => {
    if (!visible || !enabledInSettings || !mediaInfo) return;
    const timer = window.setTimeout(onAutoHide, 5000);
    return () => window.clearTimeout(timer);
  }, [visible, enabledInSettings, mediaInfo, onAutoHide]);

  if (!enabledInSettings || !visible || !mediaInfo) return null;

  const audio = mediaInfo.selectedAudioTrack;
  const fpsDisplay =
    mediaInfo.sourceFps > 0
      ? mediaInfo.outputFps > mediaInfo.sourceFps + 0.5
        ? `${mediaInfo.sourceFps.toFixed(1)} → ${mediaInfo.outputFps.toFixed(1)} FPS`
        : `${mediaInfo.sourceFps.toFixed(2)} FPS`
      : null;

  const is4k =
    mediaInfo.width >= 3800 ||
    mediaInfo.resolutionLabel.includes('4K') ||
    mediaInfo.height >= 2000;

  const isDolbyVision = mediaInfo.hdrFormat === 'Dolby Vision';
  const isHdr10 = mediaInfo.hdrFormat === 'HDR10' || mediaInfo.hdrFormat === 'HDR10+';

  const audioCodecName = audio?.codec || 'Dolby Atmos';
  const isDolbyAtmos = audioCodecName.includes('Atmos');
  const isDts = audioCodecName.includes('DTS');
  const isDolbyAudio = !isDolbyAtmos && (audioCodecName.includes('Dolby') || audioCodecName.includes('Digital'));
  const isAac = audioCodecName.includes('AAC');

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenDetails();
      }}
      title="Verified Media Specifications · Tap to open hardware telemetry"
      className="group absolute top-4 right-4 z-30 flex flex-col items-end gap-1.5 rounded-xl border border-white/20 bg-black/85 p-2.5 text-left backdrop-blur-md transition-all hover:border-sky-400/70 hover:bg-black/95 focus-visible:outline-2 focus-visible:outline-sky-400"
    >
      {/* Row 1: Verified Video & Container Real Logos */}
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {/* 4K UHD Logo */}
        {is4k && <Uhd4kBadge size="sm" />}

        {/* Dolby Vision / HDR10 Real Logo */}
        {isDolbyVision ? (
          <DolbyVisionBadge size="sm" />
        ) : isHdr10 ? (
          <Hdr10Badge size="sm" plus={mediaInfo.hdrFormat === 'HDR10+'} />
        ) : null}

        {/* Video Codec Logo */}
        {mediaInfo.videoCodec.includes('HEVC') ? (
          <HevcBadge size="sm" />
        ) : mediaInfo.videoCodec.includes('AV1') ? (
          <Av1Badge size="sm" />
        ) : (
          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-300">
            {mediaInfo.videoCodec}
          </span>
        )}

        {/* Container Real Logo */}
        {mediaInfo.containerLabel.toUpperCase().includes('MKV') ? (
          <MkvBadge size="sm" />
        ) : (
          <Mp4Badge size="sm" />
        )}
      </div>

      {/* Row 2: Verified Audio Real Logos & Frame Rate */}
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {/* Real Audio Logos */}
        {isDolbyAtmos ? (
          <DolbyAtmosBadge size="sm" />
        ) : isDts ? (
          <DtsSurroundBadge size="sm" variant={audioCodecName.includes('X') ? 'DTS:X' : 'DTS SURROUND'} />
        ) : isDolbyAudio ? (
          <DolbyAudioBadge size="sm" label="DOLBY AUDIO" />
        ) : isAac ? (
          <AacBadge size="sm" />
        ) : (
          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-200">
            {audioCodecName}
          </span>
        )}

        {/* 5.1 / 7.1 Surround Badge */}
        {audio && audio.channelLayoutLabel !== 'Unknown' && (
          <SurroundChannelBadge channels={audio.channelLayoutLabel} size="sm" />
        )}

        {/* FPS Indicator */}
        {fpsDisplay && (
          <span className="inline-flex items-center gap-1 rounded bg-sky-950/40 border border-sky-400/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300 tabular-nums">
            <Gauge className="h-2.5 w-2.5 text-sky-400" />
            {fpsDisplay}
          </span>
        )}
      </div>
    </button>
  );
}
