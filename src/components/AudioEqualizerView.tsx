import React, { useMemo, useState } from 'react';
import { RotateCcw, Volume2 } from 'lucide-react';
import type {
  AudioDspConfig,
  EqPresetId,
  VirtualChannelLayout,
  VirtualSpeakerRole,
} from '../types/media';
import {
  createDefaultAudioDspConfig,
  EQ_BANDS_HZ,
  EQ_PRESETS,
  getSpeakersForLayout,
  playSpeakerTestChime,
  SPEAKER_META,
} from '../utils/audioDspEngine';

interface AudioEqualizerViewProps {
  config: AudioDspConfig;
  onChange: (updater: (prev: AudioDspConfig) => AudioDspConfig) => void;
  compact?: boolean;
}

const LAYOUT_OPTIONS: Array<{ id: VirtualChannelLayout; label: string }> = [
  { id: 'STEREO_2_0', label: 'Stereo 2.0' },
  { id: 'VIRTUAL_5_1', label: 'Virtual 5.1 CH' },
  { id: 'VIRTUAL_7_1', label: 'Virtual 7.1 CH' },
  { id: 'VIRTUAL_9_1', label: 'Virtual 9.1 CH' },
];

export function AudioEqualizerView({
  config,
  onChange,
  compact = false,
}: AudioEqualizerViewProps) {
  const activeRoles = useMemo(
    () => getSpeakersForLayout(config.channelLayout),
    [config.channelLayout]
  );
  const [selectedRole, setSelectedRole] = useState<VirtualSpeakerRole>('FL');

  const effectiveSelectedRole = activeRoles.includes(selectedRole) ? selectedRole : activeRoles[0];
  const activeSpeakerCal = config.speakers[effectiveSelectedRole];
  const activeSpeakerMeta = SPEAKER_META[effectiveSelectedRole];

  return (
    <div className={compact ? 'space-y-5' : 'space-y-6'}>
      {!compact && (
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Cinema Equalizer & Virtual 5.1–9.1 Surround
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Real-time 10-band Web Audio EQ, HRTF 3D/Spatial speaker virtualization, per-speaker calibration, and True Cinematic Sound.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(() => createDefaultAudioDspConfig())}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-black px-4 text-xs font-semibold text-zinc-200 hover:border-sky-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Audio DSP</span>
          </button>
        </div>
      )}

      {/* Acoustic Processing Modes */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#090910] p-4">
          <label className="flex cursor-pointer items-start justify-between gap-3">
            <div>
              <span className="block font-display text-sm font-semibold text-white">
                True Cinematic Sound
              </span>
              <span className="mt-1 block text-xs text-zinc-400">
                Sub-harmonic LFE crossover, dialogue clarity & theater dynamics
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.trueCinematicSound}
              onChange={(e) => {
                const checked = e.target.checked;
                onChange((prev) => ({
                  ...prev,
                  trueCinematicSound: checked,
                  ...(checked
                    ? { preset: 'TRUE_CINEMATIC', bandGainsDb: [...EQ_PRESETS.TRUE_CINEMATIC.bands] }
                    : {}),
                }));
              }}
              className="mt-0.5 h-5 w-5 accent-sky-400"
            />
          </label>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#090910] p-4 space-y-3">
          <label className="flex cursor-pointer items-start justify-between gap-3">
            <div>
              <span className="block font-display text-sm font-semibold text-white">
                3D Surround
              </span>
              <span className="mt-1 block text-xs text-zinc-400">
                Haas decorrelation & wide side/rear soundstage
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.threeDSurroundEnabled}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, threeDSurroundEnabled: e.target.checked }))
              }
              className="mt-0.5 h-5 w-5 accent-violet-500"
            />
          </label>
          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-400">Depth</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              disabled={!config.threeDSurroundEnabled}
              value={config.threeDDepth}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, threeDDepth: Number(e.target.value) }))
              }
              className="flex-1 accent-violet-500 disabled:opacity-40"
            />
            <span className="w-10 text-right font-mono text-xs text-zinc-200 tabular-nums">
              {Math.round(config.threeDDepth * 100)}%
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#090910] p-4 space-y-3">
          <label className="flex cursor-pointer items-start justify-between gap-3">
            <div>
              <span className="block font-display text-sm font-semibold text-white">
                Spatial Surround
              </span>
              <span className="mt-1 block text-xs text-zinc-400">
                Binaural HRTF height channels & acoustic room reflections
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.spatialSurroundEnabled}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, spatialSurroundEnabled: e.target.checked }))
              }
              className="mt-0.5 h-5 w-5 accent-sky-400"
            />
          </label>
          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-400">Immersion</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              disabled={!config.spatialSurroundEnabled}
              value={config.spatialImmersion}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, spatialImmersion: Number(e.target.value) }))
              }
              className="flex-1 accent-sky-400 disabled:opacity-40"
            />
            <span className="w-10 text-right font-mono text-xs text-zinc-200 tabular-nums">
              {Math.round(config.spatialImmersion * 100)}%
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Virtual 5.1 / 7.1 / 9.1 Speaker Configuration */}
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#090910] p-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-white">
              Virtual Speaker Configuration
            </h3>
            <span className="font-mono text-xs text-sky-400 tabular-nums">
              {activeRoles.length} Active Channels
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LAYOUT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, channelLayout: opt.id }))}
                className={`h-10 rounded-xl px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  config.channelLayout === opt.id
                    ? 'bg-violet-600 text-white'
                    : 'border border-white/10 bg-black text-zinc-300 hover:border-white/25'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Interactive SVG Soundstage Radar */}
          <div className="flex flex-col items-center rounded-xl border border-white/10 bg-black p-4">
            <svg viewBox="0 0 260 240" className="h-56 w-full max-w-[280px]">
              <circle cx="130" cy="120" r="95" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
              <circle cx="130" cy="120" r="60" fill="none" stroke="rgba(56,189,248,0.18)" strokeDasharray="3 3" strokeWidth="1" />
              <line x1="130" y1="20" x2="130" y2="220" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <line x1="30" y1="120" x2="230" y2="120" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

              {/* Listener Center */}
              <circle cx="130" cy="120" r="9" fill="#38BDF8" fillOpacity="0.2" stroke="#38BDF8" strokeWidth="1.5" />
              <text x="130" y="139" textAnchor="middle" fill="#71717A" fontSize="9" fontFamily="monospace">
                LISTENER
              </text>

              {activeRoles.map((role) => {
                const meta = SPEAKER_META[role];
                const cal = config.speakers[role];
                const rad = ((meta.azimuthDeg - 90) * Math.PI) / 180;
                const radius = role === 'LFE' ? 76 : meta.elevationDeg > 0 ? 60 : 95;
                const cx = 130 + Math.cos(rad) * radius;
                const cy = 120 + Math.sin(rad) * radius;
                const isSelected = effectiveSelectedRole === role;

                return (
                  <g
                    key={role}
                    onClick={() => setSelectedRole(role)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 15 : 12}
                      fill={
                        !cal.enabled
                          ? '#27272A'
                          : isSelected
                            ? '#38BDF8'
                            : meta.elevationDeg > 0
                              ? '#6D28D9'
                              : '#8B5CF6'
                      }
                      stroke={isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.35)'}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                    <text
                      x={cx}
                      y={cy + 3.5}
                      textAnchor="middle"
                      fill={isSelected ? '#000000' : '#FFFFFF'}
                      fontSize="8.5"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {role}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Speaker Calibration Controls */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-black/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-white">
                  {activeSpeakerMeta.name} ({effectiveSelectedRole})
                </p>
                <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
                  Azimuth {activeSpeakerMeta.azimuthDeg}° · Elevation {activeSpeakerMeta.elevationDeg}°
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void playSpeakerTestChime(effectiveSelectedRole)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 text-xs font-medium text-sky-300 hover:bg-sky-400/20"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Test Tone</span>
                </button>
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-xs text-zinc-200">
                  <input
                    type="checkbox"
                    checked={activeSpeakerCal.enabled}
                    onChange={(e) => {
                      const enabled = e.target.checked;
                      onChange((prev) => ({
                        ...prev,
                        speakers: {
                          ...prev.speakers,
                          [effectiveSelectedRole]: { ...activeSpeakerCal, enabled },
                        },
                      }));
                    }}
                    className="accent-sky-400"
                  />
                  <span>Active</span>
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Channel Level Trim</span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {activeSpeakerCal.gainDb >= 0 ? `+${activeSpeakerCal.gainDb.toFixed(1)}` : activeSpeakerCal.gainDb.toFixed(1)} dB
                </span>
              </div>
              <input
                type="range"
                min={-12}
                max={6}
                step={0.5}
                value={activeSpeakerCal.gainDb}
                onChange={(e) => {
                  const gainDb = Number(e.target.value);
                  onChange((prev) => ({
                    ...prev,
                    speakers: {
                      ...prev.speakers,
                      [effectiveSelectedRole]: { ...activeSpeakerCal, gainDb },
                    },
                  }));
                }}
                className="w-full accent-violet-500"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Acoustic Distance Delay</span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {activeSpeakerCal.delayMs.toFixed(1)} ms
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={25}
                step={0.5}
                value={activeSpeakerCal.delayMs}
                onChange={(e) => {
                  const delayMs = Number(e.target.value);
                  onChange((prev) => ({
                    ...prev,
                    speakers: {
                      ...prev.speakers,
                      [effectiveSelectedRole]: { ...activeSpeakerCal, delayMs },
                    },
                  }));
                }}
                className="w-full accent-sky-400"
              />
            </div>
          </div>
        </section>

        {/* 10-Band Cinema Equalizer */}
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#090910] p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-base font-semibold text-white">
              10-Band Parametric Equalizer
            </h3>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-200">
              <input
                type="checkbox"
                checked={config.equalizerEnabled}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, equalizerEnabled: e.target.checked }))
                }
                className="h-4 w-4 accent-violet-500"
              />
              <span>EQ Active</span>
            </label>
          </div>

          {/* Presets */}
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(EQ_PRESETS) as Array<Exclude<EqPresetId, 'CUSTOM'>>).map((presetId) => (
              <button
                key={presetId}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    preset: presetId,
                    bandGainsDb: [...EQ_PRESETS[presetId].bands],
                  }))
                }
                className={`h-9 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  config.preset === presetId
                    ? 'bg-sky-500 text-black'
                    : 'border border-white/10 bg-black text-zinc-300 hover:border-white/25'
                }`}
              >
                {EQ_PRESETS[presetId].label}
              </button>
            ))}
          </div>

          {/* 10 Frequency Bands */}
          <div className="space-y-2.5 pt-1">
            {EQ_BANDS_HZ.map((freq, idx) => {
              const val = config.bandGainsDb[idx] ?? 0;
              const freqLabel = freq >= 1000 ? `${freq / 1000} kHz` : `${freq} Hz`;
              return (
                <div key={freq} className="flex items-center gap-3">
                  <span className="w-14 shrink-0 font-mono text-xs text-zinc-400 tabular-nums">
                    {freqLabel}
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    disabled={!config.equalizerEnabled}
                    value={val}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      onChange((prev) => {
                        const nextBands = [...prev.bandGainsDb];
                        nextBands[idx] = nextVal;
                        return {
                          ...prev,
                          preset: 'CUSTOM',
                          bandGainsDb: nextBands,
                        };
                      });
                    }}
                    className="flex-1 accent-violet-500 disabled:opacity-40"
                    aria-label={`${freqLabel} gain`}
                  />
                  <span className="w-16 shrink-0 text-right font-mono text-xs font-medium text-zinc-200 tabular-nums">
                    {val >= 0 ? `+${val.toFixed(1)}` : val.toFixed(1)} dB
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
