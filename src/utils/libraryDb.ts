import type { LibraryVideoItem, OfflineRifeModel, UserSettings } from '../types/media';
import { createDefaultAudioDspConfig } from './audioDspEngine';
import { createDefaultVideoEnhancerConfig } from './videoEnhancer';

const SETTINGS_KEY = 'versionore.settings.v1';
const LIBRARY_KEY = 'versionore.library.meta.v1';
const MODELS_KEY = 'versionore.models.v1';

export const DEFAULT_SETTINGS: UserSettings = {
  decoderPreference: 'hardware',
  autoFrameRateMatching: true,
  aspectRatioMode: 'fit',
  audioPassthrough: true,
  showCodecOverlay: true,
  tvInterfaceMode: true,
  subtitleFontSizePx: 18,
  subtitleBgOpacity: 0.72,
  motion: {
    interpolationMode: 'ORIGINAL',
    strength: 'MEDIUM',
    inferenceMode: 'AUTO',
    frameBlending: false,
    artifactReduction: true,
    sceneChangeDetection: true,
    useGpuOrNnapi: true,
    onlineQuality: 'BALANCED',
    selectedModelId: 'rife-v4.6-lite',
    cloudEndpointUrl: '',
  },
  audioDsp: createDefaultAudioDspConfig(),
  videoEnhancer: createDefaultVideoEnhancerConfig(),
};

export const DEFAULT_RIFE_MODELS: OfflineRifeModel[] = [
  {
    id: 'rife-v4.6-lite',
    name: 'RIFE v4.6 Lite (INT8 NNAPI)',
    architecture: 'RIFE-v4.6-ONNX',
    sizeMb: 28.4,
    downloaded: false,
    requiresWebGpuOrNnapi: true,
  },
  {
    id: 'rife-v4.15-cinema',
    name: 'RIFE v4.15 Cinema (FP16 Vulkan)',
    architecture: 'RIFE-v4.15-ONNX',
    sizeMb: 64.2,
    downloaded: false,
    requiresWebGpuOrNnapi: true,
  },
];

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      motion: {
        ...DEFAULT_SETTINGS.motion,
        ...(parsed.motion ?? {}),
      },
      audioDsp: {
        ...DEFAULT_SETTINGS.audioDsp,
        ...(parsed.audioDsp ?? {}),
        speakers: {
          ...DEFAULT_SETTINGS.audioDsp.speakers,
          ...(parsed.audioDsp?.speakers ?? {}),
        },
      },
      videoEnhancer: {
        ...DEFAULT_SETTINGS.videoEnhancer,
        ...(parsed.videoEnhancer ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadModels(): OfflineRifeModel[] {
  try {
    const raw = localStorage.getItem(MODELS_KEY);
    if (!raw) return DEFAULT_RIFE_MODELS;
    return JSON.parse(raw) as OfflineRifeModel[];
  } catch {
    return DEFAULT_RIFE_MODELS;
  }
}

export function saveModels(models: OfflineRifeModel[]): void {
  try {
    localStorage.setItem(MODELS_KEY, JSON.stringify(models));
  } catch {
    // Ignore
  }
}

export interface PersistedVideoMeta {
  id: string;
  isFavorite: boolean;
  lastPositionSec: number;
  lastPlayedMs: number;
}

export function loadPersistedVideoMeta(): Record<string, PersistedVideoMeta> {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    return raw ? (JSON.parse(raw) as Record<string, PersistedVideoMeta>) : {};
  } catch {
    return {};
  }
}

export function savePersistedVideoMeta(items: LibraryVideoItem[]): void {
  try {
    const map: Record<string, PersistedVideoMeta> = {};
    for (const item of items) {
      map[item.id] = {
        id: item.id,
        isFavorite: item.isFavorite,
        lastPositionSec: item.lastPositionSec,
        lastPlayedMs: item.lastPlayedMs,
      };
    }
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export async function extractVideoPosterAndDimensions(
  file: File
): Promise<{ width: number; height: number; durationSec: number; thumbnailDataUrl: string | null; objectUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    const cleanup = () => {
      video.onloadedmetadata = null;
      video.onseeked = null;
      video.onerror = null;
    };

    const timeout = window.setTimeout(() => {
      cleanup();
      resolve({
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        durationSec: isFinite(video.duration) ? video.duration : 0,
        thumbnailDataUrl: null,
        objectUrl,
      });
    }, 3500);

    video.onloadedmetadata = () => {
      const targetTime = isFinite(video.duration) && video.duration > 2 ? Math.min(2, video.duration * 0.15) : 0.1;
      video.currentTime = targetTime;
    };

    video.onseeked = () => {
      window.clearTimeout(timeout);
      let thumb: string | null = null;
      try {
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          const canvas = document.createElement('canvas');
          const scale = Math.min(1, 480 / video.videoWidth);
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            thumb = canvas.toDataURL('image/jpeg', 0.82);
          }
        }
      } catch {
        thumb = null;
      }
      cleanup();
      resolve({
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        durationSec: isFinite(video.duration) ? video.duration : 0,
        thumbnailDataUrl: thumb,
        objectUrl,
      });
    };

    video.onerror = () => {
      window.clearTimeout(timeout);
      cleanup();
      resolve({
        width: 0,
        height: 0,
        durationSec: 0,
        thumbnailDataUrl: null,
        objectUrl,
      });
    };
  });
}
