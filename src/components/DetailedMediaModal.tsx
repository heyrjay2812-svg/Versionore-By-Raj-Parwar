import React from 'react';
import { X } from 'lucide-react';
import type { DetectedMediaInfo } from '../types/media';

interface DetailedMediaModalProps {
  mediaInfo: DetectedMediaInfo | null;
  onClose: () => void;
}

function formatBitrate(bps: number): string {
  if (!bps || bps <= 0) return 'Variable / N/A';
  if (bps >= 1_000_000) return `${(bps / 1_000_000).toFixed(2)} Mbps`;
  return `${Math.round(bps / 1000)} kbps`;
}

export function DetailedMediaModal({ mediaInfo, onClose }: DetailedMediaModalProps) {
  if (!mediaInfo) return null;
  const audio = mediaInfo.selectedAudioTrack;

  const rows: Array<[string, string]> = [
    ['Container Format', mediaInfo.containerLabel],
    ['Resolution', mediaInfo.width > 0 ? `${mediaInfo.width} × ${mediaInfo.height} (${mediaInfo.resolutionLabel})` : 'Unknown'],
    ['Video Codec', `${mediaInfo.videoCodec} (${mediaInfo.videoMimeDetail})`],
    ['Color / HDR Transfer', mediaInfo.hdrFormat],
    ['Actual Source FPS', mediaInfo.sourceFps > 0 ? `${mediaInfo.sourceFps.toFixed(3)} fps` : 'Measuring...'],
    ['Output FPS', mediaInfo.outputFps > 0 ? `${mediaInfo.outputFps.toFixed(3)} fps` : 'Original'],
    ['Video Bitrate', formatBitrate(mediaInfo.videoBitrateBps)],
    ['Selected Audio Track', audio ? audio.label : 'None detected'],
    ['Audio Codec', audio ? audio.codec : 'N/A'],
    ['Channel Layout', audio ? audio.channelLayoutLabel : 'N/A'],
    ['Audio Sample Rate', audio && audio.sampleRateHz > 0 ? `${audio.sampleRateHz} Hz` : 'N/A'],
    ['Audio Bitrate', audio ? formatBitrate(audio.bitrateBps) : 'N/A'],
    [
      'Hardware Decode Probe',
      mediaInfo.capabilities.hardwareAccelerated
        ? 'Hardware Accelerated (MediaCapabilities)'
        : mediaInfo.capabilities.smooth
          ? 'Software / Smooth Playback'
          : 'Standard Browser Decoder',
    ],
    ['Display HDR Support', mediaInfo.capabilities.displayHdrCapable ? 'HDR Display Detected' : 'SDR Display'],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-white/15 bg-[#090910] p-6 text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Verified Media & Hardware Telemetry
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {mediaInfo.probedFromBinary
                ? 'Inspected directly from container binary headers & MediaCapabilities API (never guessed from filename).'
                : 'Inspected from runtime decoder & browser MediaCapabilities API.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"
            aria-label="Close telemetry"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-white/5">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <span className="text-zinc-400">{label}</span>
              <span className="text-right font-mono text-xs font-medium text-zinc-100 tabular-nums">
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
