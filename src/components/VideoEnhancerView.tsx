import React from 'react';
import { Columns2, RotateCcw, Sparkles } from 'lucide-react';
import type { VideoEnhancerConfig } from '../types/media';
import { createDefaultVideoEnhancerConfig, ENHANCER_PRESETS } from '../utils/videoEnhancer';

interface VideoEnhancerViewProps {
  config: VideoEnhancerConfig;
  onChange: (updater: (prev: VideoEnhancerConfig) => VideoEnhancerConfig) => void;
  compact?: boolean;
}

export function VideoEnhancerView({ config, onChange, compact = false }: VideoEnhancerViewProps) {
  const applyPreset = (presetId: VideoEnhancerConfig['preset']) => {
    const preset = ENHANCER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChange((prev) => ({
      ...prev,
      enabled: preset.id !== 'OFF',
      preset: preset.id,
      sharpness: preset.sharpness,
      contrast: preset.contrast,
      saturation: preset.saturation,
      brightness: preset.brightness,
      temperature: preset.temperature,
      denoise: preset.denoise,
    }));
  };

  const resetAll = () => {
    const defaults = createDefaultVideoEnhancerConfig();
    onChange(() => ({ ...defaults, enabled: true }));
  };

  const sliders: Array<{
    key: 'sharpness' | 'contrast' | 'saturation' | 'brightness' | 'temperature' | 'denoise';
    label: string;
    min: number;
    max: number;
    step: number;
    formatValue: (v: number) => string;
  }> = [
    {
      key: 'sharpness',
      label: 'Detail Sharpness (Unsharp Kernel)',
      min: 0,
      max: 1,
      step: 0.01,
      formatValue: (v) => `${Math.round(v * 100)}%`,
    },
    {
      key: 'contrast',
      label: 'Dynamic Contrast',
      min: 0.75,
      max: 1.45,
      step: 0.01,
      formatValue: (v) => `${Math.round(v * 100)}%`,
    },
    {
      key: 'saturation',
      label: 'Color Saturation',
      min: 0.7,
      max: 1.5,
      step: 0.01,
      formatValue: (v) => `${Math.round(v * 100)}%`,
    },
    {
      key: 'brightness',
      label: 'Shadow Brightness',
      min: 0.75,
      max: 1.35,
      step: 0.01,
      formatValue: (v) => `${Math.round(v * 100)}%`,
    },
    {
      key: 'temperature',
      label: 'Color Temperature (Cool / Warm)',
      min: -0.3,
      max: 0.3,
      step: 0.01,
      formatValue: (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}`,
    },
    {
      key: 'denoise',
      label: 'Noise & Banding Reduction',
      min: 0,
      max: 1,
      step: 0.01,
      formatValue: (v) => `${Math.round(v * 100)}%`,
    },
  ];

  return (
    <div className={compact ? 'space-y-5' : 'grid grid-cols-1 gap-6 lg:grid-cols-12'}>
      {/* Left Column: Master Toggles & Optical Presets */}
      <section
        className={`space-y-5 rounded-2xl border border-white/10 bg-[#090910] p-5 ${
          compact ? '' : 'lg:col-span-5'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-violet-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Cinema Video Enhancer
              </h2>
              <p className="text-xs text-zinc-400">
                Real-time SVG/CSS optical filter & Android Media3 OpenGL ES 2.0 shader pipeline
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={resetAll}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-black px-3 text-xs font-medium text-zinc-300 hover:border-sky-400 hover:text-white"
            title="Reset to Cinema Vivid defaults"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4">
          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4">
            <div>
              <span className="block text-sm font-medium text-zinc-100">
                Enable Real-Time Enhancement
              </span>
              <span className="block text-xs text-zinc-500">
                Applies unsharp detail, contrast curve, color matrix, and noise smoothing
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  enabled: e.target.checked,
                  preset:
                    e.target.checked && prev.preset === 'OFF' ? 'CINEMA_VIVID' : prev.preset,
                }))
              }
              className="h-5 w-5 accent-violet-500"
            />
          </label>

          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4">
            <div className="flex items-start gap-2">
              <Columns2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <div>
                <span className="block text-sm font-medium text-zinc-100">
                  Split-Screen A/B Compare
                </span>
                <span className="block text-xs text-zinc-500">
                  Left half shows original source; right half shows enhanced output
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.splitCompareEnabled}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  enabled: e.target.checked ? true : prev.enabled,
                  splitCompareEnabled: e.target.checked,
                }))
              }
              className="h-5 w-5 accent-sky-400"
            />
          </label>

          {config.splitCompareEnabled && (
            <div className="space-y-1.5 rounded-xl border border-white/10 bg-black/50 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Split Divider Position</span>
                <span className="font-mono text-sky-400 tabular-nums">
                  {config.splitPositionPct}% Original / {100 - config.splitPositionPct}% Enhanced
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={90}
                value={config.splitPositionPct}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, splitPositionPct: Number(e.target.value) }))
                }
                className="w-full accent-sky-400"
              />
            </div>
          )}
        </div>

        <div className="space-y-2 border-t border-white/10 pt-4">
          <p className="text-xs font-medium text-zinc-400">Optical Enhancement Presets</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ENHANCER_PRESETS.map((preset) => {
              const selected =
                config.preset === preset.id && (preset.id === 'OFF' ? !config.enabled : config.enabled);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition-colors ${
                    selected
                      ? 'border-violet-500 bg-violet-600/20 text-white'
                      : 'border-white/10 bg-black text-zinc-300 hover:border-white/25'
                  }`}
                >
                  <span className="block text-xs font-semibold">{preset.label}</span>
                  <span className="mt-0.5 block text-[11px] text-zinc-400 line-clamp-1">
                    {preset.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right Column: Precision Optical Controls */}
      <section
        className={`space-y-4 rounded-2xl border border-white/10 bg-[#090910] p-5 ${
          compact ? '' : 'lg:col-span-7'
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-sky-400">
            Fine-Tune Optical Pipeline
          </h3>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            {config.enabled ? `ACTIVE · ${config.preset}` : 'BYPASSED · ORIGINAL'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {sliders.map((item) => {
            const val = config[item.key];
            return (
              <div
                key={item.key}
                className="space-y-2 rounded-xl border border-white/10 bg-black/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-zinc-200">{item.label}</span>
                  <span className="font-mono font-semibold text-sky-400 tabular-nums">
                    {item.formatValue(val)}
                  </span>
                </div>
                <input
                  type="range"
                  min={item.min}
                  max={item.max}
                  step={item.step}
                  value={val}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    onChange((prev) => ({
                      ...prev,
                      enabled: true,
                      preset: 'CUSTOM',
                      [item.key]: num,
                    }));
                  }}
                  className="h-2 w-full cursor-pointer accent-violet-500"
                />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
