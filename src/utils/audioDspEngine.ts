import type {
  AudioDspConfig,
  EqPresetId,
  VirtualChannelLayout,
  VirtualSpeakerRole,
} from '../types/media';

export const EQ_BANDS_HZ = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export const EQ_PRESETS: Record<Exclude<EqPresetId, 'CUSTOM'>, { label: string; bands: number[] }> = {
  FLAT: { label: 'Flat Reference', bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  TRUE_CINEMATIC: { label: 'True Cinematic', bands: [4.5, 3.5, 2, 0.5, -0.5, 0.5, 2.5, 3, 2.5, 2] },
  IMAX_BASS: { label: 'IMAX Deep Bass', bands: [6.5, 5.5, 3.5, 1, 0, 0, 1, 2, 2, 1.5] },
  DIALOGUE_CLARITY: { label: 'Dialogue Clarity', bands: [-2, -1.5, 0, 1.5, 3, 4, 4.5, 3, 1.5, 0.5] },
  CONCERT_HALL: { label: 'Concert Hall', bands: [2.5, 2, 1, 0.5, 0, 1, 2, 3, 3.5, 3] },
  LATE_NIGHT: { label: 'Late Night', bands: [-3, -2, 0.5, 2, 2.5, 2.5, 2, 1, 0, -1] },
};

export interface SpeakerMeta {
  role: VirtualSpeakerRole;
  name: string;
  azimuthDeg: number;
  elevationDeg: number;
  defaultDelayMs: number;
}

export const SPEAKER_META: Record<VirtualSpeakerRole, SpeakerMeta> = {
  FL: { role: 'FL', name: 'Front Left', azimuthDeg: -30, elevationDeg: 0, defaultDelayMs: 0 },
  FR: { role: 'FR', name: 'Front Right', azimuthDeg: 30, elevationDeg: 0, defaultDelayMs: 0 },
  FC: { role: 'FC', name: 'Center Dialogue', azimuthDeg: 0, elevationDeg: 0, defaultDelayMs: 0.5 },
  LFE: { role: 'LFE', name: 'Subwoofer (LFE)', azimuthDeg: 0, elevationDeg: -15, defaultDelayMs: 1.0 },
  SL: { role: 'SL', name: 'Side Surround L', azimuthDeg: -100, elevationDeg: 0, defaultDelayMs: 5.5 },
  SR: { role: 'SR', name: 'Side Surround R', azimuthDeg: 100, elevationDeg: 0, defaultDelayMs: 5.5 },
  BL: { role: 'BL', name: 'Rear Back L', azimuthDeg: -145, elevationDeg: 0, defaultDelayMs: 8.5 },
  BR: { role: 'BR', name: 'Rear Back R', azimuthDeg: 145, elevationDeg: 0, defaultDelayMs: 8.5 },
  FLH: { role: 'FLH', name: 'Front Height L', azimuthDeg: -35, elevationDeg: 40, defaultDelayMs: 7.0 },
  FRH: { role: 'FRH', name: 'Front Height R', azimuthDeg: 35, elevationDeg: 40, defaultDelayMs: 7.0 },
};

export function getSpeakersForLayout(layout: VirtualChannelLayout): VirtualSpeakerRole[] {
  switch (layout) {
    case 'STEREO_2_0':
      return ['FL', 'FR'];
    case 'VIRTUAL_5_1':
      return ['FL', 'FR', 'FC', 'LFE', 'SL', 'SR'];
    case 'VIRTUAL_7_1':
      return ['FL', 'FR', 'FC', 'LFE', 'SL', 'SR', 'BL', 'BR'];
    case 'VIRTUAL_9_1':
      return ['FL', 'FR', 'FC', 'LFE', 'SL', 'SR', 'BL', 'BR', 'FLH', 'FRH'];
  }
}

export function createDefaultAudioDspConfig(): AudioDspConfig {
  const speakers = {} as AudioDspConfig['speakers'];
  (Object.keys(SPEAKER_META) as VirtualSpeakerRole[]).forEach((role) => {
    speakers[role] = {
      role,
      gainDb: 0,
      delayMs: SPEAKER_META[role].defaultDelayMs,
      enabled: true,
    };
  });
  return {
    equalizerEnabled: true,
    preset: 'TRUE_CINEMATIC',
    bandGainsDb: [...EQ_PRESETS.TRUE_CINEMATIC.bands],
    channelLayout: 'VIRTUAL_7_1',
    threeDSurroundEnabled: true,
    threeDDepth: 0.65,
    spatialSurroundEnabled: true,
    spatialImmersion: 0.7,
    trueCinematicSound: true,
    speakers,
  };
}

function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

function sphericalToCartesian(azimuthDeg: number, elevationDeg: number, radius = 2.2) {
  const az = (azimuthDeg * Math.PI) / 180;
  const el = (elevationDeg * Math.PI) / 180;
  const x = radius * Math.cos(el) * Math.sin(az);
  const y = radius * Math.sin(el);
  const z = -radius * Math.cos(el) * Math.cos(az);
  return { x, y, z };
}

function createCinemaImpulseResponse(ctx: AudioContext, durationSec = 0.75): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const decay = Math.pow(1 - t, 3.4);
      // Early reflections + smooth theater tail
      const noise = (Math.random() * 2 - 1) * decay * 0.25;
      data[i] = i < 240 ? noise * 0.45 : noise;
    }
  }
  return buffer;
}

interface SpeakerBus {
  role: VirtualSpeakerRole;
  gain: GainNode;
  delay: DelayNode;
  panner: PannerNode;
  filter?: BiquadFilterNode;
}

class VideoAudioGraph {
  readonly ctx: AudioContext;
  private source: MediaElementAudioSourceNode;
  private eqFilters: BiquadFilterNode[];
  private splitter: ChannelSplitterNode;
  private sumBus: GainNode;
  private dryBus: GainNode;
  private wetBus: GainNode;
  private convolver: ConvolverNode;
  private cinemaCompressor: DynamicsCompressorNode;
  private masterGain: GainNode;
  private speakerBuses: Record<VirtualSpeakerRole, SpeakerBus>;

  constructor(videoEl: HTMLVideoElement, initialConfig: AudioDspConfig) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();
    this.source = this.ctx.createMediaElementSource(videoEl);

    // 10-Band Equalizer
    this.eqFilters = EQ_BANDS_HZ.map((freq, idx) => {
      const f = this.ctx.createBiquadFilter();
      f.type = idx === 0 ? 'lowshelf' : idx === EQ_BANDS_HZ.length - 1 ? 'highshelf' : 'peaking';
      f.frequency.value = freq;
      f.Q.value = 1.4;
      f.gain.value = 0;
      return f;
    });

    for (let i = 0; i < this.eqFilters.length - 1; i++) {
      this.eqFilters[i].connect(this.eqFilters[i + 1]);
    }
    this.source.connect(this.eqFilters[0]);

    this.splitter = this.ctx.createChannelSplitter(2);
    this.eqFilters[this.eqFilters.length - 1].connect(this.splitter);

    this.sumBus = this.ctx.createGain();
    this.sumBus.gain.value = 0.5;
    this.splitter.connect(this.sumBus, 0);
    this.splitter.connect(this.sumBus, 1);

    this.dryBus = this.ctx.createGain();
    this.wetBus = this.ctx.createGain();
    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = createCinemaImpulseResponse(this.ctx);

    this.cinemaCompressor = this.ctx.createDynamicsCompressor();
    this.cinemaCompressor.threshold.value = -16;
    this.cinemaCompressor.knee.value = 18;
    this.cinemaCompressor.ratio.value = 2.6;
    this.cinemaCompressor.attack.value = 0.008;
    this.cinemaCompressor.release.value = 0.18;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.95;

    this.dryBus.connect(this.cinemaCompressor);
    this.wetBus.connect(this.convolver);
    this.convolver.connect(this.cinemaCompressor);
    this.cinemaCompressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Create Virtual 9.1 HRTF Speaker Matrix
    this.speakerBuses = {} as Record<VirtualSpeakerRole, SpeakerBus>;
    (Object.keys(SPEAKER_META) as VirtualSpeakerRole[]).forEach((role) => {
      const meta = SPEAKER_META[role];
      const gain = this.ctx.createGain();
      const delay = this.ctx.createDelay(0.1);
      const panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      const coords = sphericalToCartesian(meta.azimuthDeg, meta.elevationDeg);
      panner.positionX.value = coords.x;
      panner.positionY.value = coords.y;
      panner.positionZ.value = coords.z;

      let filter: BiquadFilterNode | undefined;
      if (role === 'LFE') {
        filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 95;
      } else if (role === 'FC') {
        filter = this.ctx.createBiquadFilter();
        filter.type = 'peaking';
        filter.frequency.value = 2600;
        filter.Q.value = 1.1;
        filter.gain.value = 2.5;
      } else if (role === 'FLH' || role === 'FRH') {
        filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 320;
      }

      // Route channel source -> optional filter -> delay -> gain -> HRTF panner -> dry/wet buses
      if (role === 'FL' || role === 'SL' || role === 'BL' || role === 'FLH') {
        if (filter) {
          this.splitter.connect(filter, 0);
          filter.connect(delay);
        } else {
          this.splitter.connect(delay, 0);
        }
      } else if (role === 'FR' || role === 'SR' || role === 'BR' || role === 'FRH') {
        if (filter) {
          this.splitter.connect(filter, 1);
          filter.connect(delay);
        } else {
          this.splitter.connect(delay, 1);
        }
      } else {
        if (filter) {
          this.sumBus.connect(filter);
          filter.connect(delay);
        } else {
          this.sumBus.connect(delay);
        }
      }

      delay.connect(gain);
      gain.connect(panner);
      panner.connect(this.dryBus);
      if (role !== 'LFE') {
        panner.connect(this.wetBus);
      }

      this.speakerBuses[role] = { role, gain, delay, panner, filter };
    });

    this.applyConfig(initialConfig);
  }

  resumeIfSuspended() {
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  applyConfig(cfg: AudioDspConfig) {
    const now = this.ctx.currentTime;

    // 1. Update 10-band EQ
    this.eqFilters.forEach((filter, idx) => {
      const targetDb = cfg.equalizerEnabled ? (cfg.bandGainsDb[idx] ?? 0) : 0;
      filter.gain.setTargetAtTime(targetDb, now, 0.03);
    });

    // 2. Determine active speakers for selected 2.0 / 5.1 / 7.1 / 9.1 layout
    const activeSet = new Set(getSpeakersForLayout(cfg.channelLayout));

    (Object.keys(this.speakerBuses) as VirtualSpeakerRole[]).forEach((role) => {
      const bus = this.speakerBuses[role];
      const cal = cfg.speakers[role];
      const isLayoutActive = activeSet.has(role) && (cal?.enabled ?? true);

      let roleBaseMix = 0;
      if (isLayoutActive) {
        if (role === 'FL' || role === 'FR') {
          roleBaseMix = 0.85;
        } else if (role === 'FC') {
          roleBaseMix = cfg.trueCinematicSound ? 0.55 : 0.35;
        } else if (role === 'LFE') {
          roleBaseMix = cfg.trueCinematicSound ? 0.48 : 0.25;
        } else if (role === 'SL' || role === 'SR') {
          roleBaseMix = cfg.threeDSurroundEnabled ? 0.28 + cfg.threeDDepth * 0.42 : 0.16;
        } else if (role === 'BL' || role === 'BR') {
          roleBaseMix = cfg.threeDSurroundEnabled ? 0.22 + cfg.threeDDepth * 0.36 : 0.12;
        } else if (role === 'FLH' || role === 'FRH') {
          roleBaseMix = cfg.spatialSurroundEnabled ? 0.2 + cfg.spatialImmersion * 0.4 : 0.06;
        }
      }

      const trim = cal ? dbToLinear(cal.gainDb) : 1;
      bus.gain.gain.setTargetAtTime(roleBaseMix * trim, now, 0.03);
      bus.delay.delayTime.setTargetAtTime(
        Math.min(0.08, Math.max(0, (cal?.delayMs ?? SPEAKER_META[role].defaultDelayMs) / 1000)),
        now,
        0.03
      );
    });

    // 3. Spatial & True Cinematic theater room reflection mix
    const wetAmount = cfg.spatialSurroundEnabled
      ? 0.12 + cfg.spatialImmersion * 0.26 + (cfg.trueCinematicSound ? 0.08 : 0)
      : cfg.trueCinematicSound
        ? 0.12
        : 0;
    this.wetBus.gain.setTargetAtTime(wetAmount, now, 0.04);
    this.dryBus.gain.setTargetAtTime(cfg.trueCinematicSound ? 0.92 : 1.0, now, 0.04);
    this.cinemaCompressor.ratio.setTargetAtTime(cfg.trueCinematicSound ? 3.0 : 1.2, now, 0.05);
  }
}

const elementGraphMap = new WeakMap<HTMLVideoElement, VideoAudioGraph>();

export function attachAndSyncAudioDsp(
  videoEl: HTMLVideoElement | null,
  config: AudioDspConfig
): void {
  if (!videoEl) return;
  try {
    let graph = elementGraphMap.get(videoEl);
    if (!graph) {
      graph = new VideoAudioGraph(videoEl, config);
      elementGraphMap.set(videoEl, graph);
    } else {
      graph.applyConfig(config);
    }
    graph.resumeIfSuspended();
  } catch {
    // Ignore if browser restricts AudioContext before user gesture
  }
}

export async function playSpeakerTestChime(role: VirtualSpeakerRole): Promise<void> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const panner = ctx.createPanner();
  panner.panningModel = 'HRTF';

  const meta = SPEAKER_META[role];
  const coords = sphericalToCartesian(meta.azimuthDeg, meta.elevationDeg, 2.0);
  panner.positionX.value = coords.x;
  panner.positionY.value = coords.y;
  panner.positionZ.value = coords.z;

  osc.type = role === 'LFE' ? 'sine' : 'triangle';
  osc.frequency.setValueAtTime(role === 'LFE' ? 68 : role === 'FLH' || role === 'FRH' ? 660 : 440, ctx.currentTime);

  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);

  osc.connect(gain);
  gain.connect(panner);
  panner.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + 0.58);
  window.setTimeout(() => void ctx.close(), 700);
}
