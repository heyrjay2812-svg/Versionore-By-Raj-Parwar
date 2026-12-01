import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cloud, Cpu, HardDriveDownload } from 'lucide-react';
import type {
  InferenceMode,
  InterpolationMode,
  MotionConfig,
  MotionStrength,
  OfflineRifeModel,
  OnlineQuality,
} from '../types/media';

interface MotionAiViewProps {
  motion: MotionConfig;
  models: OfflineRifeModel[];
  onChangeMotion: (updater: (prev: MotionConfig) => MotionConfig) => void;
  onToggleModelDownload: (modelId: string) => void;
}

const INTERPOLATION_MODES: Array<{ id: InterpolationMode; label: string }> = [
  { id: 'ORIGINAL', label: 'Original FPS' },
  { id: 'FPS_24_TO_48', label: '24 to 48 FPS' },
  { id: 'FPS_24_TO_60', label: '24 to 60 FPS' },
  { id: 'FPS_30_TO_60', label: '30 to 60 FPS' },
  { id: 'FPS_30_TO_90', label: '30 to 90 FPS' },
  { id: 'FPS_30_TO_120', label: '30 to 120 FPS' },
  { id: 'AUTO_AI_SMOOTHNESS', label: 'Auto AI Smoothness' },
];

export function MotionAiView({
  motion,
  models,
  onChangeMotion,
  onToggleModelDownload,
}: MotionAiViewProps) {
  const [webGpuAvailable, setWebGpuAvailable] = useState<boolean | null>(null);
  const [downlinkMbps, setDownlinkMbps] = useState<number | null>(null);
  const [endpointDraft, setEndpointDraft] = useState(motion.cloudEndpointUrl);
  const [cloudProbeStatus, setCloudProbeStatus] = useState<string | null>(null);

  useEffect(() => {
    const nav = navigator as Navigator & {
      gpu?: { requestAdapter: () => Promise<unknown | null> };
      connection?: { downlink?: number };
    };
    if (nav.gpu) {
      nav.gpu
        .requestAdapter()
        .then((adapter) => setWebGpuAvailable(Boolean(adapter)))
        .catch(() => setWebGpuAvailable(false));
    } else {
      setWebGpuAvailable(false);
    }
    if (nav.connection?.downlink) {
      setDownlinkMbps(nav.connection.downlink);
    }
  }, []);

  const selectedModel = models.find((m) => m.id === motion.selectedModelId);

  const probeCloudEndpoint = async () => {
    const clean = endpointDraft.trim();
    onChangeMotion((prev) => ({ ...prev, cloudEndpointUrl: clean }));
    if (!clean.startsWith('https://')) {
      setCloudProbeStatus('Enter an HTTPS remote GPU endpoint URL (no API keys embedded in client).');
      return;
    }
    setCloudProbeStatus('Probing remote GPU /health...');
    try {
      const res = await fetch(`${clean.replace(/\/$/, '')}/health`, { method: 'GET' });
      setCloudProbeStatus(res.ok ? 'Remote Cloud GPU service reachable.' : `Remote returned HTTP ${res.status}.`);
    } catch {
      setCloudProbeStatus('Remote Cloud GPU endpoint unreachable from this browser.');
    }
  };

  const isBypassed = motion.interpolationMode === 'ORIGINAL';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">
          AI Motion Interpolation Engine (MEMC)
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Dual Online Cloud GPU and Offline RIFE architecture. Never fakes interpolation by duplicating frames or altering FPS labels.
        </p>
      </div>

      {/* Honest Engine Availability Status */}
      <div className="rounded-2xl border border-white/10 bg-[#090910] p-5">
        <div className="flex items-start gap-3">
          {isBypassed ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          )}
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              {isBypassed
                ? 'Original FPS Mode Active (MEMC Bypassed)'
                : 'Real-Time Interpolation Unavailable in Web Preview — Using Original Playback'}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              {isBypassed
                ? 'Frames render at native source cadence without optical-flow synthesis.'
                : 'Authentic RIFE frame synthesis requires either the native Android NDK ONNX/Vulkan runtime (see /android/INTEGRATION_GUIDE.md) or an active HTTPS Cloud GPU inference server. Output FPS remains locked to actual source FPS.'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Interpolation Controls */}
        <section className="space-y-5 rounded-2xl border border-white/10 bg-[#090910] p-6">
          <div>
            <h3 className="font-display text-base font-semibold text-white">Target Frame Rate Mode</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {INTERPOLATION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMotion((prev) => ({ ...prev, interpolationMode: m.id }))}
                  className={`h-10 rounded-xl px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    motion.interpolationMode === m.id
                      ? 'bg-violet-600 text-white'
                      : 'border border-white/10 bg-black text-zinc-300 hover:border-white/25'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-zinc-200">
              Motion Interpolation Strength
            </h3>
            <div className="mt-2.5 flex gap-2">
              {(['LOW', 'MEDIUM', 'HIGH'] as MotionStrength[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeMotion((prev) => ({ ...prev, strength: s }))}
                  className={`h-10 flex-1 rounded-xl text-xs font-semibold ${
                    motion.strength === s
                      ? 'bg-sky-500 text-black'
                      : 'border border-white/10 bg-black text-zinc-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-4">
            {[
              {
                key: 'frameBlending' as const,
                label: 'Frame Blending Control',
                desc: 'Smooth optical-flow fallback blending across ambiguous edges',
              },
              {
                key: 'artifactReduction' as const,
                label: 'Motion Artifact Reduction',
                desc: 'Suppress haloing around fast foreground silhouettes',
              },
              {
                key: 'sceneChangeDetection' as const,
                label: 'Scene-Change Detection',
                desc: 'Bypass synthesis across hard cuts to prevent ghost frames',
              },
            ].map((item) => (
              <label key={item.key} className="flex cursor-pointer items-center justify-between gap-4 py-1">
                <div>
                  <span className="block text-sm font-medium text-zinc-100">{item.label}</span>
                  <span className="block text-xs text-zinc-500">{item.desc}</span>
                </div>
                <input
                  type="checkbox"
                  checked={motion[item.key]}
                  onChange={(e) =>
                    onChangeMotion((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                  className="h-5 w-5 accent-violet-500"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Online & Offline Architecture */}
        <section className="space-y-5 rounded-2xl border border-white/10 bg-[#090910] p-6">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Online / Offline Mode Switching
            </h3>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'ONLINE', label: 'Online' },
                  { id: 'OFFLINE', label: 'Offline' },
                  { id: 'AUTO', label: 'Auto Switch' },
                ] as Array<{ id: InferenceMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMotion((prev) => ({ ...prev, inferenceMode: m.id }))}
                  className={`h-10 rounded-xl text-xs font-semibold ${
                    motion.inferenceMode === m.id
                      ? 'bg-violet-600 text-white'
                      : 'border border-white/10 bg-black text-zinc-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Online Cloud GPU Section */}
          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-sky-400">
                <Cloud className="h-4 w-4" />
                Online Cloud GPU Mode
              </span>
              <span className="font-mono text-xs text-zinc-400 tabular-nums">
                {downlinkMbps ? `Link ~${downlinkMbps} Mbps` : 'Link speed n/a'}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="url"
                value={endpointDraft}
                onChange={(e) => setEndpointDraft(e.target.value)}
                placeholder="https://gpu-inference.example.com"
                className="h-10 flex-1 rounded-xl border border-white/10 bg-black px-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={probeCloudEndpoint}
                className="h-10 rounded-xl bg-sky-500 px-4 text-xs font-semibold text-black hover:bg-sky-400 whitespace-nowrap"
              >
                Verify Endpoint
              </button>
            </div>
            {cloudProbeStatus && <p className="text-xs text-zinc-400">{cloudProbeStatus}</p>}
            <div className="flex gap-2">
              {(['FAST', 'BALANCED', 'CINEMA_MASTER'] as OnlineQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onChangeMotion((prev) => ({ ...prev, onlineQuality: q }))}
                  className={`h-9 flex-1 rounded-lg text-[11px] font-medium ${
                    motion.onlineQuality === q
                      ? 'bg-white/15 text-white'
                      : 'border border-white/10 text-zinc-400'
                  }`}
                >
                  {q.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Offline RIFE Model Manager */}
          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-violet-400">
                <Cpu className="h-4 w-4" />
                Offline RIFE Model Manager
              </span>
              <span className="font-mono text-xs text-zinc-400">
                {webGpuAvailable === null
                  ? 'Probing GPU...'
                  : webGpuAvailable
                    ? 'WebGPU Ready (Android: NNAPI/Vulkan)'
                    : 'Android NNAPI/Vulkan Required'}
              </span>
            </div>

            <div className="space-y-2">
              {models.map((model) => (
                <div
                  key={model.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-zinc-100">{model.name}</p>
                    <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      {model.architecture} · {model.sizeMb} MB ·{' '}
                      {model.downloaded ? 'Cached locally' : 'Requires Android NDK + model binary'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeMotion((prev) => ({ ...prev, selectedModelId: model.id }));
                      onToggleModelDownload(model.id);
                    }}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs font-medium text-zinc-200 hover:border-violet-400"
                  >
                    <HardDriveDownload className="h-3.5 w-3.5" />
                    <span>{selectedModel?.id === model.id ? 'Selected' : 'Select'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
