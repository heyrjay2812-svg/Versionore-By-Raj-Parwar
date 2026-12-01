import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  AudioLines,
  Captions,
  FastForward,
  Film,
  Info,
  Maximize2,
  Pause,
  PictureInPicture2,
  Play,
  Rewind,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AspectRatioMode,
  AudioDspConfig,
  DetectedMediaInfo,
  DetectedSubtitleTrack,
  LibraryVideoItem,
  UserSettings,
  VideoEnhancerConfig,
} from '../types/media';
import { attachAndSyncAudioDsp } from '../utils/audioDspEngine';
import { detectMediaMetadata } from '../utils/mediaProbe';
import { parseSubtitleFile } from '../utils/subtitles';
import {
  buildConvolveKernelMatrix,
  buildTemperatureColorMatrix,
  buildVideoCssFilter,
} from '../utils/videoEnhancer';
import { AudioEqualizerView } from './AudioEqualizerView';
import { CodecOverlay } from './CodecOverlay';
import { DetailedMediaModal } from './DetailedMediaModal';
import { DolbyAtmosWatermark } from './MediaBadges';
import { MovieSynopsisModal } from './MovieSynopsisModal';
import { VideoEnhancerView } from './VideoEnhancerView';

interface CinemaPlayerProps {
  video: LibraryVideoItem;
  settings: UserSettings;
  onUpdateProgress: (videoId: string, positionSec: number, durationSec: number) => void;
  onUpdateAspectRatio: (mode: AspectRatioMode) => void;
  onUpdateAudioDsp: (updater: (prev: AudioDspConfig) => AudioDspConfig) => void;
  onUpdateVideoEnhancer: (updater: (prev: VideoEnhancerConfig) => VideoEnhancerConfig) => void;
  onOpenMotionSettings: () => void;
  onBack: () => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '00:00';
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(rem)}` : `${pad(m)}:${pad(rem)}`;
}

export function CinemaPlayer({
  video,
  settings,
  onUpdateProgress,
  onUpdateAspectRatio,
  onUpdateAudioDsp,
  onUpdateVideoEnhancer,
  onOpenMotionSettings,
  onBack,
}: CinemaPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const compareVideoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const subtitleInputRef = useRef<HTMLInputElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(video.lastPositionSec || 0);
  const [duration, setDuration] = useState(video.durationSec || 0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [brightness, setBrightness] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [codecOverlayVisible, setCodecOverlayVisible] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [tracksPanelOpen, setTracksPanelOpen] = useState(false);
  const [eqModalOpen, setEqModalOpen] = useState(false);
  const [enhanceModalOpen, setEnhanceModalOpen] = useState(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [synopsisOpen, setSynopsisOpen] = useState(false);

  const [mediaInfo, setMediaInfo] = useState<DetectedMediaInfo | null>(null);
  const [subtitles, setSubtitles] = useState<DetectedSubtitleTrack[]>([]);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [gestureHud, setGestureHud] = useState<string | null>(null);

  const dragState = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    mode: 'none' | 'seek' | 'brightness' | 'volume';
    startVal: number;
  }>({ active: false, startX: 0, startY: 0, mode: 'none', startVal: 0 });

  // Measure real FPS via requestVideoFrameCallback when available
  const measuredFpsRef = useRef<number>(0);

  const refreshMetadata = useCallback(async () => {
    const el = videoRef.current;
    if (!el) return;
    const probed = await detectMediaMetadata(video.id, video.file, el, measuredFpsRef.current);
    setMediaInfo(probed);
  }, [video.id, video.file]);

  useEffect(() => {
    setPlaybackError(null);
    setCodecOverlayVisible(true);
    setControlsVisible(true);
    measuredFpsRef.current = 0;

    const el = videoRef.current;
    if (!el) return;

    let frameSamples = 0;
    let firstMediaTime = 0;
    let rvfcId = 0;

    const onFrame = (_now: number, metadata: { mediaTime: number }) => {
      if (frameSamples === 0) {
        firstMediaTime = metadata.mediaTime;
      }
      frameSamples++;
      const dt = metadata.mediaTime - firstMediaTime;
      if (frameSamples >= 18 && dt > 0.25) {
        const fps = (frameSamples - 1) / dt;
        if (fps > 10 && fps < 240) {
          measuredFpsRef.current = Math.round(fps * 100) / 100;
          refreshMetadata();
          return;
        }
      }
      if ('requestVideoFrameCallback' in el && frameSamples < 45) {
        rvfcId = (el as unknown as { requestVideoFrameCallback: (cb: typeof onFrame) => number }).requestVideoFrameCallback(onFrame);
      }
    };

    if ('requestVideoFrameCallback' in el) {
      rvfcId = (el as unknown as { requestVideoFrameCallback: (cb: typeof onFrame) => number }).requestVideoFrameCallback(onFrame);
    }

    return () => {
      if (rvfcId && 'cancelVideoFrameCallback' in el) {
        (el as unknown as { cancelVideoFrameCallback: (id: number) => void }).cancelVideoFrameCallback(rvfcId);
      }
    };
  }, [video.id, refreshMetadata]);

  // Sync Web Audio Equalizer & Virtual 5.1-9.1 Surround DSP
  useEffect(() => {
    attachAndSyncAudioDsp(videoRef.current, settings.audioDsp);
  }, [settings.audioDsp, isPlaying]);

  // Controls auto-hide timer
  useEffect(() => {
    if (!controlsVisible || !isPlaying || tracksPanelOpen || speedMenuOpen || eqModalOpen || enhanceModalOpen) return;
    const t = window.setTimeout(() => setControlsVisible(false), 4500);
    return () => window.clearTimeout(t);
  }, [controlsVisible, isPlaying, tracksPanelOpen, speedMenuOpen, eqModalOpen, enhanceModalOpen]);

  const splitCompareActive =
    settings.videoEnhancer.enabled &&
    settings.videoEnhancer.preset !== 'OFF' &&
    settings.videoEnhancer.splitCompareEnabled;

  // Keep Split-Screen A/B Compare overlay video synchronized with primary video
  useEffect(() => {
    const main = videoRef.current;
    const cmp = compareVideoRef.current;
    if (!splitCompareActive || !main || !cmp) return;

    const syncState = () => {
      if (Math.abs(cmp.currentTime - main.currentTime) > 0.08) {
        cmp.currentTime = main.currentTime;
      }
      cmp.playbackRate = main.playbackRate;
      if (main.paused && !cmp.paused) cmp.pause();
      else if (!main.paused && cmp.paused) cmp.play().catch(() => {});
    };

    syncState();
    const onPlay = () => {
      cmp.currentTime = main.currentTime;
      cmp.playbackRate = main.playbackRate;
      cmp.play().catch(() => {});
    };
    const onPause = () => {
      cmp.pause();
      cmp.currentTime = main.currentTime;
    };
    const onSeeked = () => {
      cmp.currentTime = main.currentTime;
    };
    const onRateChange = () => {
      cmp.playbackRate = main.playbackRate;
    };

    main.addEventListener('play', onPlay);
    main.addEventListener('pause', onPause);
    main.addEventListener('seeked', onSeeked);
    main.addEventListener('ratechange', onRateChange);
    return () => {
      main.removeEventListener('play', onPlay);
      main.removeEventListener('pause', onPause);
      main.removeEventListener('seeked', onSeeked);
      main.removeEventListener('ratechange', onRateChange);
    };
  }, [splitCompareActive, video.objectUrl]);

  // Keyboard shortcuts for Desktop & Android TV remote simulation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const el = videoRef.current;
      if (!el) return;
      if (e.key === ' ' || e.key === 'MediaPlayPause') {
        e.preventDefault();
        if (el.paused) el.play().catch(() => {});
        else el.pause();
        setControlsVisible(true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        el.currentTime = Math.min(el.duration || 0, el.currentTime + 10);
        setGestureHud('+10s');
        setControlsVisible(true);
        window.setTimeout(() => setGestureHud(null), 900);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        el.currentTime = Math.max(0, el.currentTime - 10);
        setGestureHud('-10s');
        setControlsVisible(true);
        window.setTimeout(() => setGestureHud(null), 900);
      } else if (e.key === 'Escape') {
        if (detailsOpen) setDetailsOpen(false);
        else onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailsOpen, onBack]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch((err) => setPlaybackError(err?.message || 'Unable to play video'));
    } else {
      el.pause();
    }
    setControlsVisible(true);
  };

  const handleSubtitleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const track = await parseSubtitleFile(file);
    setSubtitles((prev) => [...prev.map((s) => ({ ...s, isSelected: false })), track]);
    setSelectedSubId(track.id);
    e.target.value = '';
  };

  const handleTogglePip = async () => {
    const el = videoRef.current;
    if (!el || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await el.requestPictureInPicture();
      }
    } catch {
      // PiP not allowed or unsupported for current stream
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, select, [data-split-handle]')) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      mode: 'none',
      startVal: e.clientX - rect.left < rect.width / 2 ? brightness : volume,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const rect = containerRef.current?.getBoundingClientRect();
    const el = videoRef.current;
    if (!rect || !el) return;

    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;

    if (dragState.current.mode === 'none') {
      if (Math.abs(dx) > 18 && Math.abs(dx) > Math.abs(dy)) {
        dragState.current.mode = 'seek';
        dragState.current.startVal = el.currentTime;
      } else if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) {
        const isLeft = dragState.current.startX - rect.left < rect.width / 2;
        dragState.current.mode = isLeft ? 'brightness' : 'volume';
        dragState.current.startVal = isLeft ? brightness : volume;
      }
    }

    if (dragState.current.mode === 'brightness') {
      const next = Math.min(1.4, Math.max(0.25, dragState.current.startVal - dy / 220));
      setBrightness(next);
      setGestureHud(`Brightness ${Math.round((next / 1.4) * 100)}%`);
    } else if (dragState.current.mode === 'volume') {
      const next = Math.min(1, Math.max(0, dragState.current.startVal - dy / 200));
      setVolume(next);
      el.volume = next;
      setMuted(next === 0);
      setGestureHud(`Volume ${Math.round(next * 100)}%`);
    } else if (dragState.current.mode === 'seek') {
      const target = Math.min(el.duration || 0, Math.max(0, dragState.current.startVal + dx * 0.15));
      el.currentTime = target;
      setCurrentTime(target);
      setGestureHud(`Seek ${formatTime(target)}`);
    }
  };

  const handlePointerUp = () => {
    if (dragState.current.mode === 'none') {
      setControlsVisible((v) => {
        const next = !v;
        if (next) setCodecOverlayVisible(true);
        return next;
      });
    }
    dragState.current.active = false;
    dragState.current.mode = 'none';
    if (gestureHud) {
      window.setTimeout(() => setGestureHud(null), 700);
    }
  };

  const aspectClass =
    settings.aspectRatioMode === 'fill'
      ? 'object-cover w-full h-full'
      : settings.aspectRatioMode === '16:9'
        ? 'aspect-video w-full max-h-full object-cover'
        : settings.aspectRatioMode === '21:9'
          ? 'aspect-[21/9] w-full max-h-full object-cover'
          : 'object-contain w-full h-full';

  const motionModeLabel =
    settings.motion.interpolationMode === 'ORIGINAL'
      ? 'Original FPS'
      : 'MEMC Unavailable in Browser — Original Playback';

  const enhancerCssFilter = buildVideoCssFilter(settings.videoEnhancer, brightness);
  const denoiseBlurStd =
    settings.videoEnhancer.enabled && settings.videoEnhancer.denoise > 0.02
      ? (settings.videoEnhancer.denoise * 0.55).toFixed(2)
      : '0';

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="relative flex h-[78vh] min-h-[460px] w-full select-none items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black"
    >
      {/* Inline SVG Optical Enhancement Filter (Denoise + Unsharp Kernel + Color Temperature) */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter id="versionore-video-enhance" colorInterpolationFilters="sRGB">
            {Number(denoiseBlurStd) > 0 ? (
              <feGaussianBlur in="SourceGraphic" stdDeviation={denoiseBlurStd} result="denoised" />
            ) : null}
            <feConvolveMatrix
              in={Number(denoiseBlurStd) > 0 ? 'denoised' : 'SourceGraphic'}
              order="3"
              kernelMatrix={buildConvolveKernelMatrix(settings.videoEnhancer.sharpness)}
              preserveAlpha="true"
              result="sharpened"
            />
            <feColorMatrix
              in="sharpened"
              type="matrix"
              values={buildTemperatureColorMatrix(settings.videoEnhancer.temperature)}
            />
          </filter>
        </defs>
      </svg>

      <video
        ref={videoRef}
        src={video.objectUrl}
        playsInline
        preload="auto"
        style={{ filter: enhancerCssFilter }}
        className={aspectClass}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          if (video.lastPositionSec > 1 && video.lastPositionSec < (el.duration || 0) - 2) {
            el.currentTime = video.lastPositionSec;
          }
          setDuration(isFinite(el.duration) ? el.duration : 0);
          el.playbackRate = speed;
          el.play().catch(() => {});
          refreshMetadata();
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setCurrentTime(el.currentTime);
          if (compareVideoRef.current && splitCompareActive) {
            if (Math.abs(compareVideoRef.current.currentTime - el.currentTime) > 0.14) {
              compareVideoRef.current.currentTime = el.currentTime;
            }
          }
          if (isFinite(el.duration) && el.duration > 0) {
            setDuration(el.duration);
            onUpdateProgress(video.id, el.currentTime, el.duration);
          }
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() =>
          setPlaybackError(
            'Browser decoder cannot play this container/codec directly. Use Android Media3 ExoPlayer (Export Android Source) for full MKV/HEVC/AC3/DTS support.'
          )
        }
      >
        {subtitles.map((sub) => (
          <track
            key={sub.id}
            kind="subtitles"
            label={sub.label}
            src={sub.vttObjectUrl}
            default={sub.id === selectedSubId}
          />
        ))}
      </video>

      {/* Split-Screen A/B Compare Layer (Left = Original, Right = Enhanced) */}
      {splitCompareActive && (
        <>
          <video
            ref={compareVideoRef}
            src={video.objectUrl}
            muted
            playsInline
            preload="auto"
            style={{
              filter: `brightness(${brightness})`,
              clipPath: `inset(0 ${100 - settings.videoEnhancer.splitPositionPct}% 0 0)`,
            }}
            className={`pointer-events-none absolute inset-0 m-auto ${aspectClass}`}
          />
          <div
            data-split-handle="true"
            onPointerDown={(e) => {
              e.stopPropagation();
              const container = containerRef.current;
              if (!container) return;
              const updateSplit = (clientX: number) => {
                const rect = container.getBoundingClientRect();
                const pct = Math.max(10, Math.min(90, Math.round(((clientX - rect.left) / rect.width) * 100)));
                onUpdateVideoEnhancer((prev) => ({ ...prev, splitPositionPct: pct }));
              };
              updateSplit(e.clientX);
              const onMove = (ev: PointerEvent) => updateSplit(ev.clientX);
              const onUp = () => {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
              };
              window.addEventListener('pointermove', onMove);
              window.addEventListener('pointerup', onUp);
            }}
            style={{ left: `${settings.videoEnhancer.splitPositionPct}%` }}
            className="absolute bottom-0 top-0 z-10 w-5 -translate-x-1/2 cursor-ew-resize"
            title="Drag to compare Original vs Enhanced"
          >
            <div className="mx-auto h-full w-0.5 bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.8)]" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-sky-400 bg-black/85 font-mono text-[10px] font-bold text-sky-400 shadow-lg">
              A|B
            </div>
          </div>
          <div className="pointer-events-none absolute left-4 top-20 z-10 rounded-md border border-white/15 bg-black/75 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
            Original
          </div>
          <div className="pointer-events-none absolute right-4 top-20 z-10 rounded-md border border-violet-500/40 bg-black/75 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-violet-300">
            Enhanced · {settings.videoEnhancer.preset}
          </div>
        </>
      )}

      {/* Right-Top Corner Codec Information Overlay */}
      <CodecOverlay
        mediaInfo={mediaInfo}
        visible={codecOverlayVisible}
        enabledInSettings={settings.showCodecOverlay}
        onAutoHide={() => setCodecOverlayVisible(false)}
        onOpenDetails={() => setDetailsOpen(true)}
      />

      {/* Down-Right Side: Fake Transparent Dolby Atmos Watermark Logo */}
      <div className="pointer-events-auto absolute bottom-5 right-5 z-30 select-none">
        <DolbyAtmosWatermark
          onClick={() => setSynopsisOpen(true)}
          className="cursor-pointer opacity-40 transition-opacity duration-300 hover:opacity-95"
        />
      </div>

      {/* Gesture HUD */}
      {gestureHud && (
        <div className="pointer-events-none absolute z-30 rounded-xl border border-white/15 bg-black/85 px-4 py-2 font-mono text-sm font-semibold text-sky-400 tabular-nums backdrop-blur-md">
          {gestureHud}
        </div>
      )}

      {/* Playback Error Notice */}
      {playbackError && (
        <div className="absolute bottom-24 left-6 right-6 z-30 rounded-xl border border-rose-500/40 bg-rose-950/85 px-4 py-3 text-sm text-rose-100 backdrop-blur-md">
          {playbackError}
        </div>
      )}

      {/* Player Chrome Controls */}
      {controlsVisible && (
        <div className="absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-black/75 via-transparent to-black/85 p-4">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4 pr-48">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black/60 text-white hover:border-sky-400"
                aria-label="Back to library"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h2 className="truncate font-display text-base font-semibold text-white">
                  {video.title}
                </h2>
                <button
                  type="button"
                  onClick={onOpenMotionSettings}
                  className="truncate text-xs text-zinc-400 hover:text-sky-400"
                >
                  {motionModeLabel}
                </button>
              </div>
            </div>
          </div>

          {/* Center Transport */}
          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
              }}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-black/55 text-white hover:bg-white/15"
              aria-label="Rewind 10 seconds"
            >
              <Rewind className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg shadow-violet-600/30 hover:bg-violet-500"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="h-7 w-7" /> : <Play className="ml-0.5 h-7 w-7" />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (videoRef.current) {
                  videoRef.current.currentTime = Math.min(videoRef.current.duration || 0, videoRef.current.currentTime + 10);
                }
              }}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-black/55 text-white hover:bg-white/15"
              aria-label="Forward 10 seconds"
            >
              <FastForward className="h-5 w-5" />
            </button>
          </div>

          {/* Bottom Scrubber & Toolbar */}
          <div className="space-y-3">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={currentTime}
              onChange={(e) => {
                const next = Number(e.target.value);
                setCurrentTime(next);
                if (videoRef.current) videoRef.current.currentTime = next;
              }}
              className="h-1.5 w-full cursor-pointer accent-sky-400"
              aria-label="Seek timeline"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-zinc-200 tabular-nums">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const el = videoRef.current;
                    if (!el) return;
                    const nextMuted = !muted;
                    el.muted = nextMuted;
                    setMuted(nextMuted);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
                  aria-label={muted ? 'Unmute' : 'Mute'}
                >
                  {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>

              <div className="relative flex items-center gap-1.5">
                {/* Speed Selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setSpeedMenuOpen((v) => !v)}
                    className="h-10 rounded-lg border border-white/10 bg-black/60 px-3 font-mono text-xs font-medium text-zinc-100 hover:border-sky-400 whitespace-nowrap"
                  >
                    {speed}x
                  </button>
                  {speedMenuOpen && (
                    <div className="absolute bottom-12 right-0 z-40 grid grid-cols-2 gap-1 rounded-xl border border-white/15 bg-[#0c0c14] p-2 shadow-xl">
                      {SPEED_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setSpeed(opt);
                            if (videoRef.current) videoRef.current.playbackRate = opt;
                            setSpeedMenuOpen(false);
                          }}
                          className={`rounded-lg px-3 py-1.5 font-mono text-xs ${
                            speed === opt ? 'bg-violet-600 text-white' : 'text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          {opt}x
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setEnhanceModalOpen(true)}
                  className={`flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap ${
                    settings.videoEnhancer.enabled
                      ? 'border-violet-500/60 bg-violet-600/20 text-violet-200'
                      : 'border-white/10 bg-black/60 text-zinc-200 hover:border-violet-400'
                  }`}
                >
                  <Sparkles className="h-4 w-4 text-violet-400" />
                  <span>{settings.videoEnhancer.enabled ? 'Enhanced' : 'Enhance'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEqModalOpen(true)}
                  className="flex h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-black/60 px-3 text-xs font-medium text-sky-300 hover:border-sky-400 whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-4 w-4 text-sky-400" />
                  <span>EQ · {settings.audioDsp.channelLayout.replace('VIRTUAL_', '').replace('STEREO_', '').replace('_', '.')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTracksPanelOpen((v) => !v)}
                  className="flex h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-black/60 px-3 text-xs text-zinc-200 hover:border-sky-400 whitespace-nowrap"
                >
                  <AudioLines className="h-4 w-4 text-sky-400" />
                  <span>Tracks</span>
                </button>

                <button
                  type="button"
                  onClick={() => subtitleInputRef.current?.click()}
                  className="flex h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-black/60 px-3 text-xs text-zinc-200 hover:border-violet-400 whitespace-nowrap"
                >
                  <Captions className="h-4 w-4 text-violet-400" />
                  <span>Load Sub</span>
                </button>
                <input
                  ref={subtitleInputRef}
                  type="file"
                  accept=".srt,.vtt,.ass,.ssa"
                  onChange={handleSubtitleUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => {
                    const order: AspectRatioMode[] = ['fit', 'fill', '16:9', '21:9'];
                    const next = order[(order.indexOf(settings.aspectRatioMode) + 1) % order.length];
                    onUpdateAspectRatio(next);
                  }}
                  className="flex h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-black/60 px-3 text-xs text-zinc-200 hover:border-white/30 whitespace-nowrap"
                  title="Cycle aspect ratio"
                >
                  <Maximize2 className="h-4 w-4" />
                  <span className="uppercase">{settings.aspectRatioMode}</span>
                </button>

                <button
                  type="button"
                  onClick={handleTogglePip}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-black/60 text-zinc-200 hover:border-white/30"
                  aria-label="Picture in Picture"
                  title="Picture-in-Picture"
                >
                  <PictureInPicture2 className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setSynopsisOpen(true)}
                  className="flex h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-black/60 px-3 text-xs text-zinc-200 hover:border-sky-400 whitespace-nowrap"
                  title="Movie Synopsis & Cover Art"
                >
                  <Film className="h-4 w-4 text-sky-400" />
                  <span>Synopsis</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDetailsOpen(true)}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-black/60 text-sky-400 hover:border-sky-400"
                  aria-label="Media telemetry"
                  title="Inspect detected media codecs"
                >
                  <Info className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenMotionSettings}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-black/60 text-violet-400 hover:border-violet-400"
                  aria-label="Motion AI settings"
                  title="AI Motion Settings"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tracks & Subtitles Drawer */}
      {tracksPanelOpen && (
        <div
          className="absolute bottom-20 right-4 z-40 w-80 rounded-xl border border-white/15 bg-[#0b0b12]/95 p-4 backdrop-blur-md"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="text-sm font-semibold text-white">Audio & Subtitle Tracks</span>
            <button
              type="button"
              onClick={() => setTracksPanelOpen(false)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <div className="mt-3 space-y-3 text-xs">
            <div>
              <p className="font-medium text-zinc-400">Detected Audio</p>
              {mediaInfo?.audioTracks.length ? (
                mediaInfo.audioTracks.map((t) => (
                  <div key={t.id} className="mt-1 rounded-lg bg-white/5 px-2.5 py-1.5 text-zinc-200">
                    {t.label} · {t.codec} · {t.channelLayoutLabel}
                  </div>
                ))
              ) : (
                <p className="mt-1 text-zinc-500">No discrete audio track exposed</p>
              )}
            </div>
            <div>
              <p className="font-medium text-zinc-400">External Subtitles (SRT / ASS / SSA / VTT)</p>
              <div className="mt-1 space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedSubId(null)}
                  className={`block w-full rounded-lg px-2.5 py-1.5 text-left ${
                    selectedSubId === null ? 'bg-violet-600/30 text-white' : 'text-zinc-400 hover:bg-white/5'
                  }`}
                >
                  Subtitles Off
                </button>
                {subtitles.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubId(sub.id)}
                    className={`block w-full truncate rounded-lg px-2.5 py-1.5 text-left ${
                      selectedSubId === sub.id ? 'bg-violet-600/30 text-white' : 'text-zinc-300 hover:bg-white/5'
                    }`}
                  >
                    {sub.label} ({sub.format})
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {detailsOpen && <DetailedMediaModal mediaInfo={mediaInfo} onClose={() => setDetailsOpen(false)} />}

      {eqModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setEqModalOpen(false)}
        >
          <div
            className="max-h-[88vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-white/15 bg-[#06060b] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Live Equalizer & Virtual 5.1–9.1 Surround
                </h2>
                <p className="text-xs text-zinc-400">
                  Real-time Web Audio DSP active on playback stream
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEqModalOpen(false)}
                className="h-9 rounded-lg border border-white/15 px-3 text-xs font-medium text-zinc-200 hover:border-sky-400"
              >
                Done
              </button>
            </div>
            <AudioEqualizerView config={settings.audioDsp} onChange={onUpdateAudioDsp} compact />
          </div>
        </div>
      )}
      {enhanceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setEnhanceModalOpen(false)}
        >
          <div
            className="max-h-[88vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-white/15 bg-[#06060b] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Cinema Video Enhancer (Real-Time Optical Pipeline)
                </h2>
                <p className="text-xs text-zinc-400">
                  Adjust detail sharpness, dynamic contrast, saturation, temperature, noise reduction & A/B split compare
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnhanceModalOpen(false)}
                className="h-9 rounded-lg border border-white/15 px-3 text-xs font-medium text-zinc-200 hover:border-violet-400"
              >
                Done
              </button>
            </div>
            <VideoEnhancerView
              config={settings.videoEnhancer}
              onChange={onUpdateVideoEnhancer}
              compact
            />
          </div>
        </div>
      )}
      {/* Movie Synopsis & Cover Art Modal */}
      {synopsisOpen && (
        <MovieSynopsisModal
          movie={video}
          onClose={() => setSynopsisOpen(false)}
          onPlay={() => setSynopsisOpen(false)}
        />
      )}
    </div>
  );
}
