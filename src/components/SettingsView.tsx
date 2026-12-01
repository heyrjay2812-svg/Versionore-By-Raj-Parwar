import React, { useState } from 'react';
import type { AspectRatioMode, DecoderPreference, UserSettings } from '../types/media';
import { AudioEqualizerView } from './AudioEqualizerView';
import { VideoEnhancerView } from './VideoEnhancerView';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (updater: (prev: UserSettings) => UserSettings) => void;
  onOpenMotionAi: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onOpenMotionAi,
}: SettingsViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'general' | 'audio' | 'video'>('audio');

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Player, Audio DSP & System Settings</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Configure Virtual 5.1–9.1 Surround, 10-band Equalizer, Media3 decoder behavior, Codec Overlay, and Android TV interface.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#090910] p-1 self-start">
          <button
            type="button"
            onClick={() => setActiveSubTab('audio')}
            className={`h-9 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap ${
              activeSubTab === 'audio' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Equalizer & 5.1–9.1 Surround
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('video')}
            className={`h-9 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap ${
              activeSubTab === 'video' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Video Enhancer
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('general')}
            className={`h-9 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap ${
              activeSubTab === 'general' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Playback & Appearance
          </button>
        </div>
      </div>

      {activeSubTab === 'audio' ? (
        <AudioEqualizerView
          config={settings.audioDsp}
          onChange={(updater) =>
            onUpdateSettings((prev) => ({ ...prev, audioDsp: updater(prev.audioDsp) }))
          }
        />
      ) : activeSubTab === 'video' ? (
        <VideoEnhancerView
          config={settings.videoEnhancer}
          onChange={(updater) =>
            onUpdateSettings((prev) => ({ ...prev, videoEnhancer: updater(prev.videoEnhancer) }))
          }
        />
      ) : (

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Playback Section */}
        <section className="space-y-5 rounded-2xl border border-white/10 bg-[#090910] p-6">
          <h2 className="font-display text-base font-semibold text-sky-400">Playback</h2>

          <div>
            <p className="text-xs font-medium text-zinc-400">Decoding Pipeline</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'hardware', label: 'Hardware Decoding' },
                  { id: 'software', label: 'Software Decoding' },
                ] as Array<{ id: DecoderPreference; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, decoderPreference: opt.id }))
                  }
                  className={`h-10 rounded-xl text-xs font-semibold ${
                    settings.decoderPreference === opt.id
                      ? 'bg-violet-600 text-white'
                      : 'border border-white/10 bg-black text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-400">Default Aspect Ratio</p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {(['fit', 'fill', '16:9', '21:9'] as AspectRatioMode[]).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, aspectRatioMode: ratio }))
                  }
                  className={`h-10 rounded-xl text-xs font-semibold uppercase ${
                    settings.aspectRatioMode === ratio
                      ? 'bg-sky-500 text-black'
                      : 'border border-white/10 bg-black text-zinc-300'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-4">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-sm font-medium text-zinc-100">
                  Auto Frame Rate Matching
                </span>
                <span className="block text-xs text-zinc-500">
                  Matches Android display refresh mode to detected source FPS
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.autoFrameRateMatching}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    autoFrameRateMatching: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-violet-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-sm font-medium text-zinc-100">
                  HDMI / eARC Audio Passthrough
                </span>
                <span className="block text-xs text-zinc-500">
                  Passes Dolby Digital, Dolby Digital Plus, Atmos, DTS when sink supports it
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.audioPassthrough}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    audioPassthrough: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-violet-500"
              />
            </label>
          </div>
        </section>

        {/* Appearance & AI Motion Summary */}
        <section className="space-y-5 rounded-2xl border border-white/10 bg-[#090910] p-6">
          <h2 className="font-display text-base font-semibold text-violet-400">
            Appearance & Subtitles
          </h2>

          <div className="space-y-3">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-sm font-medium text-zinc-100">
                  Right-Top Codec Information Overlay
                </span>
                <span className="block text-xs text-zinc-500">
                  Shows verified video/audio codec badges for 5 seconds on playback start or tap
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.showCodecOverlay}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    showCodecOverlay: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-sky-400"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <span className="block text-sm font-medium text-zinc-100">
                  Android TV 10-Foot Interface
                </span>
                <span className="block text-xs text-zinc-500">
                  Enables D-pad focus layout and large 10-foot poster navigation
                </span>
              </div>
              <input
                type="checkbox"
                checked={settings.tvInterfaceMode}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    tvInterfaceMode: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-sky-400"
              />
            </label>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400">Subtitle Font Size</span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {settings.subtitleFontSizePx} px
              </span>
            </div>
            <input
              type="range"
              min={14}
              max={32}
              value={settings.subtitleFontSizePx}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  subtitleFontSizePx: Number(e.target.value),
                }))
              }
              className="w-full accent-violet-500"
            />
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-white">AI Motion Defaults</h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Mode: {settings.motion.interpolationMode} · {settings.motion.inferenceMode} · Strength: {settings.motion.strength}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenMotionAi}
                className="h-10 rounded-xl border border-white/15 bg-black px-4 text-xs font-semibold text-sky-400 hover:border-sky-400 whitespace-nowrap"
              >
                Configure MEMC
              </button>
            </div>
          </div>
        </section>
      </div>
      )}
    </div>
  );
}
