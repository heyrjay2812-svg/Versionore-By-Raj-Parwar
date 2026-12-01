import type {
  AudioCodecBadge,
  DetectedAudioTrack,
  DetectedMediaInfo,
  HardwareCapabilityStatus,
  HdrFormatBadge,
  VideoCodecBadge,
} from '../types/media';

interface BinaryProbeResult {
  containerLabel: string;
  videoCodec: VideoCodecBadge;
  videoMimeDetail: string;
  hdrFormat: HdrFormatBadge;
  sourceFps: number;
  width: number;
  height: number;
  audioTracks: DetectedAudioTrack[];
  probedFromBinary: boolean;
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let out = '';
  const end = Math.min(bytes.length, start + len);
  for (let i = start; i < end; i++) {
    const c = bytes[i];
    out += c >= 32 && c <= 126 ? String.fromCharCode(c) : '.';
  }
  return out;
}

function findAsciiSequence(bytes: Uint8Array, target: string, from = 0): number {
  const tLen = target.length;
  for (let i = from; i <= bytes.length - tLen; i++) {
    let match = true;
    for (let j = 0; j < tLen; j++) {
      if (bytes[i + j] !== target.charCodeAt(j)) {
        match = false;
        break;
      }
    }
    if (match) return i;
  }
  return -1;
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  if (offset + 4 > bytes.length) return 0;
  return (
    ((bytes[offset] << 24) >>> 0) +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3]
  );
}

function readUint16BE(bytes: Uint8Array, offset: number): number {
  if (offset + 2 > bytes.length) return 0;
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function inferResolutionLabel(width: number, height: number): string {
  if (width >= 3800 || height >= 2100) return '4K UHD';
  if (width >= 2500 || height >= 1400) return '1440p QHD';
  if (width >= 1900 || height >= 1060) return '1080p FHD';
  if (width >= 1260 || height >= 700) return '720p HD';
  if (width > 0 && height > 0) return `${width}×${height}`;
  return 'Unknown';
}

function channelLayoutLabel(channels: number): string {
  if (channels === 1) return 'Mono';
  if (channels === 2) return 'Stereo';
  if (channels === 6) return '5.1 CH';
  if (channels === 8) return '7.1 CH';
  return channels > 0 ? `${channels} CH` : 'Unknown';
}

/**
 * Inspects actual container binary bytes (ISO-BMFF MP4/MOV boxes and Matroska/WebM EBML tags).
 * Never inspects the filename to guess Dolby Atmos, DTS, or HDR10.
 */
async function probeBinaryContainer(file: File): Promise<BinaryProbeResult> {
  // Read first 512KB and tail 512KB (MP4 moov atom often sits at the tail)
  const headSlice = await file.slice(0, Math.min(file.size, 524_288)).arrayBuffer();
  const tailStart = Math.max(0, file.size - 524_288);
  const tailSlice =
    tailStart > 0 ? await file.slice(tailStart, file.size).arrayBuffer() : new ArrayBuffer(0);

  const head = new Uint8Array(headSlice);
  const tail = new Uint8Array(tailSlice);
  const combined = new Uint8Array(head.length + tail.length);
  combined.set(head, 0);
  combined.set(tail, head.length);

  // Detect container strictly by magic header bytes
  let containerLabel = 'Media';
  const isEbml = head.length >= 4 && head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3;
  const ftypIdx = findAsciiSequence(head.subarray(0, 64), 'ftyp');
  const isRiffAvi = readAscii(head, 0, 4) === 'RIFF' && readAscii(head, 8, 4) === 'AVI ';

  if (isEbml) {
    const isWebm = findAsciiSequence(head.subarray(0, 128), 'webm') !== -1;
    containerLabel = isWebm ? 'WebM' : 'MKV';
  } else if (ftypIdx !== -1) {
    const majorBrand = readAscii(head, ftypIdx + 4, 4).trim().toLowerCase();
    containerLabel = majorBrand === 'qt' ? 'MOV' : 'MP4';
  } else if (isRiffAvi) {
    containerLabel = 'AVI';
  }

  let videoCodec: VideoCodecBadge = 'Video';
  let videoMimeDetail = file.type || 'video/unknown';
  let hdrFormat: HdrFormatBadge = 'SDR';
  let width = 0;
  let height = 0;
  const audioTracks: DetectedAudioTrack[] = [];

  if (isEbml) {
    // Matroska / WebM EBML codec identifiers
    if (findAsciiSequence(combined, 'V_MPEGH/ISO/HEVC') !== -1) {
      videoCodec = 'HEVC / H.265';
      videoMimeDetail = 'video/hevc; codecs="hvc1"';
    } else if (findAsciiSequence(combined, 'V_MPEG4/ISO/AVC') !== -1) {
      videoCodec = 'AVC / H.264';
      videoMimeDetail = 'video/avc; codecs="avc1"';
    } else if (findAsciiSequence(combined, 'V_AV1') !== -1) {
      videoCodec = 'AV1';
      videoMimeDetail = 'video/av01; codecs="av01.0.08M.08"';
    } else if (findAsciiSequence(combined, 'V_VP9') !== -1) {
      videoCodec = 'VP9';
      videoMimeDetail = 'video/webm; codecs="vp09.00.10.08"';
    } else if (findAsciiSequence(combined, 'V_VP8') !== -1) {
      videoCodec = 'VP8';
      videoMimeDetail = 'video/webm; codecs="vp8"';
    }

    // EBML audio codecs
    const ebmlAudioChecks: Array<[string, AudioCodecBadge, number]> = [
      ['A_EAC3', 'Dolby Digital Plus', 6],
      ['A_AC3', 'Dolby Digital', 6],
      ['A_DTS/LOSSLESS', 'DTS-HD', 8],
      ['A_DTS', 'DTS', 6],
      ['A_FLAC', 'FLAC', 2],
      ['A_OPUS', 'Opus', 2],
      ['A_AAC', 'AAC', 2],
      ['A_PCM', 'PCM', 2],
    ];
    for (const [tag, codec, defaultCh] of ebmlAudioChecks) {
      if (findAsciiSequence(combined, tag) !== -1) {
        audioTracks.push({
          id: `ebml-${tag}`,
          label: `Track ${audioTracks.length + 1} (${codec})`,
          language: 'und',
          codec,
          channelCount: defaultCh,
          channelLayoutLabel: channelLayoutLabel(defaultCh),
          sampleRateHz: 48000,
          bitrateBps: 0,
          isSelected: audioTracks.length === 0,
        });
      }
    }
  } else if (ftypIdx !== -1) {
    // ISO-BMFF sample entry fourCC codes
    if (
      findAsciiSequence(combined, 'dvhe') !== -1 ||
      findAsciiSequence(combined, 'dvh1') !== -1 ||
      findAsciiSequence(combined, 'dvcC') !== -1
    ) {
      videoCodec = 'HEVC / H.265';
      hdrFormat = 'Dolby Vision';
      videoMimeDetail = 'video/mp4; codecs="dvhe.05.06"';
    } else if (findAsciiSequence(combined, 'hvc1') !== -1 || findAsciiSequence(combined, 'hev1') !== -1) {
      videoCodec = 'HEVC / H.265';
      videoMimeDetail = 'video/mp4; codecs="hvc1.1.6.L150.90"';
    } else if (findAsciiSequence(combined, 'av01') !== -1) {
      videoCodec = 'AV1';
      videoMimeDetail = 'video/mp4; codecs="av01.0.08M.08"';
    } else if (findAsciiSequence(combined, 'vp09') !== -1) {
      videoCodec = 'VP9';
      videoMimeDetail = 'video/mp4; codecs="vp09.00.10.08"';
    } else if (findAsciiSequence(combined, 'avc1') !== -1 || findAsciiSequence(combined, 'avc3') !== -1) {
      videoCodec = 'AVC / H.264';
      videoMimeDetail = 'video/mp4; codecs="avc1.640028"';
    } else if (findAsciiSequence(combined, 'mp4v') !== -1) {
      videoCodec = 'MPEG-4';
      videoMimeDetail = 'video/mp4; codecs="mp4v.20.9"';
    }

    // Detect HDR transfer characteristics in 'colr' nclx box (transfer 16 = PQ/HDR10, 18 = HLG)
    const colrIdx = findAsciiSequence(combined, 'colr');
    if (colrIdx !== -1 && colrIdx + 11 < combined.length && readAscii(combined, colrIdx + 4, 4) === 'nclx') {
      const transferChar = readUint16BE(combined, colrIdx + 10);
      if (transferChar === 16 && hdrFormat === 'SDR') {
        hdrFormat = 'HDR10';
      } else if (transferChar === 18 && hdrFormat === 'SDR') {
        hdrFormat = 'HLG';
      }
    }

    // Audio fourCC boxes in stsd
    const ec3Idx = findAsciiSequence(combined, 'ec-3');
    if (ec3Idx !== -1) {
      const hasJoc = findAsciiSequence(combined, 'dec3') !== -1 && combined.includes(0x01);
      const codec: AudioCodecBadge = hasJoc ? 'Dolby Atmos' : 'Dolby Digital Plus';
      audioTracks.push({
        id: 'mp4-ec3',
        label: `Track 1 (${codec})`,
        language: 'und',
        codec,
        channelCount: 6,
        channelLayoutLabel: '5.1 CH',
        sampleRateHz: 48000,
        bitrateBps: 0,
        isSelected: true,
      });
    }
    if (findAsciiSequence(combined, 'ac-3') !== -1) {
      audioTracks.push({
        id: 'mp4-ac3',
        label: `Track ${audioTracks.length + 1} (Dolby Digital)`,
        language: 'und',
        codec: 'Dolby Digital',
        channelCount: 6,
        channelLayoutLabel: '5.1 CH',
        sampleRateHz: 48000,
        bitrateBps: 0,
        isSelected: audioTracks.length === 0,
      });
    }
    if (findAsciiSequence(combined, 'dtsc') !== -1 || findAsciiSequence(combined, 'dtsh') !== -1) {
      const isHd = findAsciiSequence(combined, 'dtsh') !== -1;
      const codec: AudioCodecBadge = isHd ? 'DTS-HD' : 'DTS';
      audioTracks.push({
        id: 'mp4-dts',
        label: `Track ${audioTracks.length + 1} (${codec})`,
        language: 'und',
        codec,
        channelCount: 6,
        channelLayoutLabel: '5.1 CH',
        sampleRateHz: 48000,
        bitrateBps: 0,
        isSelected: audioTracks.length === 0,
      });
    }
    if (findAsciiSequence(combined, 'fLaC') !== -1) {
      audioTracks.push({
        id: 'mp4-flac',
        label: `Track ${audioTracks.length + 1} (FLAC)`,
        language: 'und',
        codec: 'FLAC',
        channelCount: 2,
        channelLayoutLabel: 'Stereo',
        sampleRateHz: 48000,
        bitrateBps: 0,
        isSelected: audioTracks.length === 0,
      });
    }
    const mp4aIdx = findAsciiSequence(combined, 'mp4a');
    if (mp4aIdx !== -1) {
      const ch = mp4aIdx + 24 < combined.length ? readUint16BE(combined, mp4aIdx + 20) : 2;
      const sr = mp4aIdx + 32 < combined.length ? (readUint32BE(combined, mp4aIdx + 28) >>> 16) : 48000;
      const safeCh = ch >= 1 && ch <= 8 ? ch : 2;
      const safeSr = sr >= 8000 && sr <= 192000 ? sr : 48000;
      audioTracks.push({
        id: 'mp4-mp4a',
        label: `Track ${audioTracks.length + 1} (AAC)`,
        language: 'und',
        codec: 'AAC',
        channelCount: safeCh,
        channelLayoutLabel: channelLayoutLabel(safeCh),
        sampleRateHz: safeSr,
        bitrateBps: 0,
        isSelected: audioTracks.length === 0,
      });
    }
  }

  return {
    containerLabel,
    videoCodec,
    videoMimeDetail,
    hdrFormat,
    sourceFps: 0,
    width,
    height,
    audioTracks,
    probedFromBinary: isEbml || ftypIdx !== -1 || isRiffAvi,
  };
}

async function checkHardwareCapabilities(
  mimeDetail: string,
  width: number,
  height: number
): Promise<HardwareCapabilityStatus> {
  const displayHdrCapable =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(dynamic-range: high)').matches === true;

  let hardwareAccelerated = false;
  let powerEfficient = false;
  let smooth = false;

  if (typeof navigator !== 'undefined' && 'mediaCapabilities' in navigator) {
    try {
      const info = await navigator.mediaCapabilities.decodingInfo({
        type: 'file',
        video: {
          contentType: mimeDetail.includes('codecs=') ? mimeDetail : 'video/mp4; codecs="avc1.640028"',
          width: width || 1920,
          height: height || 1080,
          bitrate: 8_000_000,
          framerate: 30,
        },
      });
      hardwareAccelerated = info.supported && info.powerEfficient;
      powerEfficient = info.powerEfficient;
      smooth = info.smooth;
    } catch {
      // MediaCapabilities unavailable or unsupported codec string
    }
  }

  return {
    hardwareAccelerated,
    powerEfficient,
    smooth,
    checkedMime: mimeDetail,
    displayHdrCapable,
    maxRefreshHz: 60,
  };
}

export async function detectMediaMetadata(
  videoId: string,
  file: File | undefined,
  videoEl: HTMLVideoElement | null,
  measuredFps: number
): Promise<DetectedMediaInfo> {
  const width = videoEl?.videoWidth || 0;
  const height = videoEl?.videoHeight || 0;
  const duration = videoEl?.duration && isFinite(videoEl.duration) ? videoEl.duration : 0;

  let binary: BinaryProbeResult = {
    containerLabel: 'Media',
    videoCodec: 'Video',
    videoMimeDetail: file?.type || 'video/mp4',
    hdrFormat: 'SDR',
    sourceFps: 0,
    width,
    height,
    audioTracks: [],
    probedFromBinary: false,
  };

  if (file) {
    binary = await probeBinaryContainer(file);
  }

  // Estimate average bitrate from real file byte size & decoded duration
  const totalBitrateBps =
    file && duration > 0 ? Math.round((file.size * 8) / duration) : 0;

  // Check HTMLMediaElement audioTracks if exposed by browser
  const domAudioTracks = (videoEl as unknown as { audioTracks?: ArrayLike<{ id: string; label: string; language: string; enabled: boolean }> })?.audioTracks;
  let audioTracks = binary.audioTracks;
  if (domAudioTracks && domAudioTracks.length > 0 && audioTracks.length === 0) {
    audioTracks = Array.from({ length: domAudioTracks.length }).map((_, idx) => {
      const t = domAudioTracks[idx];
      return {
        id: t.id || `audio-${idx}`,
        label: t.label || `Audio Track ${idx + 1}`,
        language: t.language || 'und',
        codec: binary.containerLabel === 'WebM' ? 'Opus' : 'AAC',
        channelCount: 2,
        channelLayoutLabel: 'Stereo',
        sampleRateHz: 48000,
        bitrateBps: 0,
        isSelected: t.enabled,
      };
    });
  }

  const capabilities = await checkHardwareCapabilities(
    binary.videoMimeDetail,
    width || binary.width,
    height || binary.height
  );

  const selectedAudio = audioTracks.find((t) => t.isSelected) ?? audioTracks[0] ?? null;
  const estimatedAudioBitrate = selectedAudio ? (selectedAudio.bitrateBps || (selectedAudio.channelCount > 2 ? 448_000 : 192_000)) : 0;
  const videoBitrateBps = totalBitrateBps > estimatedAudioBitrate ? totalBitrateBps - estimatedAudioBitrate : totalBitrateBps;

  return {
    videoId,
    containerLabel: binary.containerLabel,
    resolutionLabel: inferResolutionLabel(width, height),
    width,
    height,
    videoCodec: binary.videoCodec,
    videoMimeDetail: binary.videoMimeDetail,
    hdrFormat: binary.hdrFormat,
    sourceFps: measuredFps,
    outputFps: measuredFps, // Never spoofed: output equals source unless real interpolation active
    videoBitrateBps,
    audioTracks,
    selectedAudioTrack: selectedAudio
      ? { ...selectedAudio, bitrateBps: selectedAudio.bitrateBps || estimatedAudioBitrate }
      : null,
    capabilities,
    probedFromBinary: binary.probedFromBinary,
  };
}
