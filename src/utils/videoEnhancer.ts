import type { EnhancerPresetId, VideoEnhancerConfig } from '../types/media';

export interface EnhancerPresetMeta {
  id: Exclude<EnhancerPresetId, 'CUSTOM'>;
  label: string;
  description: string;
  sharpness: number;
  contrast: number;
  saturation: number;
  brightness: number;
  temperature: number;
  denoise: number;
}

export const ENHANCER_PRESETS: EnhancerPresetMeta[] = [
  {
    id: 'OFF',
    label: 'Off (Original)',
    description: 'Bypass video enhancement shaders',
    sharpness: 0,
    contrast: 1,
    saturation: 1,
    brightness: 1,
    temperature: 0,
    denoise: 0,
  },
  {
    id: 'CINEMA_VIVID',
    label: 'Cinema Vivid',
    description: 'Balanced micro-contrast, crisp detail, and rich color depth',
    sharpness: 0.38,
    contrast: 1.12,
    saturation: 1.14,
    brightness: 1.02,
    temperature: 0.03,
    denoise: 0.12,
  },
  {
    id: 'HDR_TONE_BOOST',
    label: 'HDR Tone Boost',
    description: 'Expands dynamic range & highlight punch for SDR content',
    sharpness: 0.34,
    contrast: 1.24,
    saturation: 1.18,
    brightness: 1.04,
    temperature: 0.02,
    denoise: 0.1,
  },
  {
    id: 'CRISP_DETAIL',
    label: 'Crisp Detail',
    description: 'High edge clarity for upscaled 720p/1080p streams',
    sharpness: 0.72,
    contrast: 1.08,
    saturation: 1.05,
    brightness: 1,
    temperature: 0,
    denoise: 0.2,
  },
  {
    id: 'ANIME',
    label: 'Anime & Animation',
    description: 'Clean line sharpening with banding reduction & vibrant hues',
    sharpness: 0.56,
    contrast: 1.14,
    saturation: 1.25,
    brightness: 1.02,
    temperature: 0,
    denoise: 0.34,
  },
  {
    id: 'WARM_FILM',
    label: 'Warm Film',
    description: 'Subtle tungsten film warmth with gentle shadow lift',
    sharpness: 0.22,
    contrast: 1.1,
    saturation: 1.06,
    brightness: 1.01,
    temperature: 0.16,
    denoise: 0.08,
  },
  {
    id: 'NIGHT_CLARITY',
    label: 'Night Clarity',
    description: 'Lifts dark scenes cleanly while suppressing compression noise',
    sharpness: 0.28,
    contrast: 1.05,
    saturation: 1.04,
    brightness: 1.2,
    temperature: -0.03,
    denoise: 0.42,
  },
];

export function createDefaultVideoEnhancerConfig(): VideoEnhancerConfig {
  const cinema = ENHANCER_PRESETS[1];
  return {
    enabled: false,
    preset: cinema.id,
    sharpness: cinema.sharpness,
    contrast: cinema.contrast,
    saturation: cinema.saturation,
    brightness: cinema.brightness,
    temperature: cinema.temperature,
    denoise: cinema.denoise,
    splitCompareEnabled: false,
    splitPositionPct: 50,
  };
}

export function buildConvolveKernelMatrix(sharpness: number): string {
  const s = Math.max(0, Math.min(1, sharpness)) * 0.48;
  const center = (1 + 4 * s).toFixed(4);
  const edge = (-s).toFixed(4);
  return `0 ${edge} 0 ${edge} ${center} ${edge} 0 ${edge} 0`;
}

export function buildTemperatureColorMatrix(temperature: number): string {
  const t = Math.max(-0.3, Math.min(0.3, temperature));
  const r = (1 + t * 0.35).toFixed(4);
  const b = (1 - t * 0.35).toFixed(4);
  return `${r} 0 0 0 0 0 1 0 0 0 0 0 ${b} 0 0 0 0 0 1 0`;
}

export function buildVideoCssFilter(
  config: VideoEnhancerConfig,
  gestureBrightness: number,
  svgFilterId = 'versionore-video-enhance'
): string {
  const totalBrightness = Math.max(0.2, Math.min(2.0, gestureBrightness * (config.enabled ? config.brightness : 1)));
  if (!config.enabled || config.preset === 'OFF') {
    return `brightness(${totalBrightness.toFixed(3)})`;
  }
  const needsSvgPass =
    config.sharpness > 0.02 || config.denoise > 0.02 || Math.abs(config.temperature) > 0.01;
  const svgPart = needsSvgPass ? `url(#${svgFilterId}) ` : '';
  return `${svgPart}contrast(${config.contrast.toFixed(3)}) saturate(${config.saturation.toFixed(3)}) brightness(${totalBrightness.toFixed(3)})`;
}
