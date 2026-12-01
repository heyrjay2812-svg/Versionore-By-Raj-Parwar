export type VideoCodecBadge = 'HEVC / H.265' | 'AVC / H.264' | 'AV1' | 'VP9' | 'VP8' | 'MPEG-4' | 'Video';

export type AudioCodecBadge =
  | 'Dolby Atmos'
  | 'Dolby Digital Plus'
  | 'Dolby Digital'
  | 'DTS-HD'
  | 'DTS'
  | 'AAC'
  | 'FLAC'
  | 'Opus'
  | 'PCM'
  | 'Audio';

export type HdrFormatBadge = 'SDR' | 'HDR10' | 'HDR10+' | 'Dolby Vision' | 'HLG';

export interface DetectedAudioTrack {
  id: string;
  label: string;
  language: string;
  codec: AudioCodecBadge;
  channelCount: number;
  channelLayoutLabel: string;
  sampleRateHz: number;
  bitrateBps: number;
  isSelected: boolean;
}

export interface DetectedSubtitleTrack {
  id: string;
  label: string;
  format: 'SRT' | 'VTT' | 'ASS' | 'SSA';
  vttObjectUrl: string;
  isSelected: boolean;
}

export interface HardwareCapabilityStatus {
  hardwareAccelerated: boolean;
  powerEfficient: boolean;
  smooth: boolean;
  checkedMime: string;
  displayHdrCapable: boolean;
  maxRefreshHz: number;
}

export interface DetectedMediaInfo {
  videoId: string;
  containerLabel: string;
  resolutionLabel: string;
  width: number;
  height: number;
  videoCodec: VideoCodecBadge;
  videoMimeDetail: string;
  hdrFormat: HdrFormatBadge;
  sourceFps: number;
  outputFps: number;
  videoBitrateBps: number;
  audioTracks: DetectedAudioTrack[];
  selectedAudioTrack: DetectedAudioTrack | null;
  capabilities: HardwareCapabilityStatus;
  probedFromBinary: boolean;
}

export interface LibraryVideoItem {
  id: string;
  title: string;
  folderName: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  dateAddedMs: number;
  width: number;
  height: number;
  thumbnailDataUrl: string | null;
  isFavorite: boolean;
  lastPositionSec: number;
  lastPlayedMs: number;
  objectUrl?: string;
  file?: File;
  synopsis?: string;
  tagline?: string;
  coverArtUrl?: string;
  backdropUrl?: string;
  releaseYear?: number;
  contentRating?: string;
  genres?: string[];
  director?: string;
  cast?: string[];
  audioTag?: string;
  videoTag?: string;
  containerTag?: string;
  channelsTag?: string;
  codecTag?: string;
  isDemoMovie?: boolean;
}

export type LibrarySortBy = 'name' | 'date' | 'size' | 'duration';
export type LibrarySection = 'all' | 'continue' | 'recent' | 'favorites' | 'folders';

export type InterpolationMode =
  | 'ORIGINAL'
  | 'FPS_24_TO_48'
  | 'FPS_24_TO_60'
  | 'FPS_30_TO_60'
  | 'FPS_30_TO_90'
  | 'FPS_30_TO_120'
  | 'AUTO_AI_SMOOTHNESS';

export type MotionStrength = 'LOW' | 'MEDIUM' | 'HIGH';
export type InferenceMode = 'ONLINE' | 'OFFLINE' | 'AUTO';
export type OnlineQuality = 'FAST' | 'BALANCED' | 'CINEMA_MASTER';

export interface MotionConfig {
  interpolationMode: InterpolationMode;
  strength: MotionStrength;
  inferenceMode: InferenceMode;
  frameBlending: boolean;
  artifactReduction: boolean;
  sceneChangeDetection: boolean;
  useGpuOrNnapi: boolean;
  onlineQuality: OnlineQuality;
  selectedModelId: string;
  cloudEndpointUrl: string;
}

export type AspectRatioMode = 'fit' | 'fill' | '16:9' | '21:9';
export type DecoderPreference = 'hardware' | 'software';

export type VirtualChannelLayout = 'STEREO_2_0' | 'VIRTUAL_5_1' | 'VIRTUAL_7_1' | 'VIRTUAL_9_1';

export type VirtualSpeakerRole = 'FL' | 'FR' | 'FC' | 'LFE' | 'SL' | 'SR' | 'BL' | 'BR' | 'FLH' | 'FRH';

export type EqPresetId =
  | 'FLAT'
  | 'TRUE_CINEMATIC'
  | 'IMAX_BASS'
  | 'DIALOGUE_CLARITY'
  | 'CONCERT_HALL'
  | 'LATE_NIGHT'
  | 'CUSTOM';

export interface SpeakerCalibration {
  role: VirtualSpeakerRole;
  gainDb: number;
  delayMs: number;
  enabled: boolean;
}

export interface AudioDspConfig {
  equalizerEnabled: boolean;
  preset: EqPresetId;
  bandGainsDb: number[]; // 10 bands: 31, 62, 125, 250, 500, 1k, 2k, 4k, 8k, 16k
  channelLayout: VirtualChannelLayout;
  threeDSurroundEnabled: boolean;
  threeDDepth: number; // 0..1
  spatialSurroundEnabled: boolean;
  spatialImmersion: number; // 0..1
  trueCinematicSound: boolean;
  speakers: Record<VirtualSpeakerRole, SpeakerCalibration>;
}

export type EnhancerPresetId =
  | 'OFF'
  | 'CINEMA_VIVID'
  | 'HDR_TONE_BOOST'
  | 'CRISP_DETAIL'
  | 'ANIME'
  | 'WARM_FILM'
  | 'NIGHT_CLARITY'
  | 'CUSTOM';

export interface VideoEnhancerConfig {
  enabled: boolean;
  preset: EnhancerPresetId;
  sharpness: number; // 0..1
  contrast: number; // 0.75..1.45
  saturation: number; // 0.70..1.50
  brightness: number; // 0.75..1.35
  temperature: number; // -0.30..0.30
  denoise: number; // 0..1
  splitCompareEnabled: boolean;
  splitPositionPct: number; // 10..90
}

export interface UserSettings {
  decoderPreference: DecoderPreference;
  autoFrameRateMatching: boolean;
  aspectRatioMode: AspectRatioMode;
  audioPassthrough: boolean;
  showCodecOverlay: boolean;
  tvInterfaceMode: boolean;
  subtitleFontSizePx: number;
  subtitleBgOpacity: number;
  motion: MotionConfig;
  audioDsp: AudioDspConfig;
  videoEnhancer: VideoEnhancerConfig;
}

export interface OfflineRifeModel {
  id: string;
  name: string;
  architecture: string;
  sizeMb: number;
  downloaded: boolean;
  requiresWebGpuOrNnapi: boolean;
}
