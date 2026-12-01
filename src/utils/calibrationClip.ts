/**
 * Generates a real, playable 1280x720 30fps WebM video clip using Canvas + MediaRecorder
 * + WebAudio stereo tone so users can test genuine media probing, codec badges,
 * speed control, and gestures immediately without external mock media URLs.
 */
export async function generateCinemaCalibrationClip(): Promise<File> {
  const width = 1280;
  const height = 720;
  const fps = 30;
  const durationMs = 4500;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const canvasStream = canvas.captureStream(fps);
  let combinedStream = canvasStream;
  let audioCtx: AudioContext | null = null;

  try {
    audioCtx = new AudioContext({ sampleRate: 48000 });
    const dest = audioCtx.createMediaStreamDestination();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 2.2);
    osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 4.4);
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    osc.connect(gain);
    gain.connect(dest);
    osc.start();
    const audioTrack = dest.stream.getAudioTracks()[0];
    if (audioTrack) {
      combinedStream = new MediaStream([...canvasStream.getVideoTracks(), audioTrack]);
    }
  } catch {
    // Video-only calibration stream if AudioContext blocked
  }

  const preferredMimes = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const mimeType = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 3_200_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  let rafId = 0;
  const startTime = performance.now();

  const drawFrame = (now: number) => {
    const elapsed = (now - startTime) / 1000;
    ctx.fillStyle = '#030307';
    ctx.fillRect(0, 0, width, height);

    // Subtle anamorphic sweep bar for motion clarity testing
    const sweepX = ((elapsed * 420) % (width + 240)) - 120;
    const grad = ctx.createLinearGradient(sweepX - 100, 0, sweepX + 100, height);
    grad.addColorStop(0, 'rgba(139, 92, 246, 0)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.35)');
    grad.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sweepX - 100, 0, 200, height);

    // Reference optical framing grid
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(48, 48, width - 96, height - 96);

    // Moving high-contrast motion target
    const orbX = width / 2 + Math.cos(elapsed * 2.4) * 360;
    const orbY = height / 2 + Math.sin(elapsed * 1.6) * 140;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();

    ctx.fillStyle = '#F4F4F5';
    ctx.font = '600 32px Outfit, sans-serif';
    ctx.fillText('VERSIONORE OPTICAL MOTION CALIBRATION', 72, 118);

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 20px monospace';
    ctx.fillText(`1280x720 · 30.00 FPS · T+${elapsed.toFixed(2)}s`, 72, 154);

    if (now - startTime < durationMs) {
      rafId = requestAnimationFrame(drawFrame);
    }
  };

  return new Promise<File>((resolve, reject) => {
    recorder.onstop = () => {
      cancelAnimationFrame(rafId);
      audioCtx?.close().catch(() => {});
      const blob = new Blob(chunks, { type: mimeType });
      const file = new File([blob], 'VERSIONORE_Motion_Calibration_720p30.webm', {
        type: 'video/webm',
        lastModified: Date.now(),
      });
      resolve(file);
    };
    recorder.onerror = () => {
      cancelAnimationFrame(rafId);
      audioCtx?.close().catch(() => {});
      reject(new Error('Failed to record calibration WebM clip'));
    };

    recorder.start(100);
    rafId = requestAnimationFrame(drawFrame);
    window.setTimeout(() => {
      if (recorder.state === 'recording') {
        recorder.stop();
      }
    }, durationMs);
  });
}
