import type { DetectedSubtitleTrack } from '../types/media';

function srtTimeToVtt(time: string): string {
  return time.trim().replace(',', '.');
}

function assTimeToVtt(time: string): string {
  // ASS format: H:MM:SS.cc -> VTT: 0H:MM:SS.cc0
  const parts = time.trim().split(':');
  if (parts.length !== 3) return '00:00:00.000';
  const h = parts[0].padStart(2, '0');
  const m = parts[1].padStart(2, '0');
  const [sec, cs = '00'] = parts[2].split('.');
  return `${h}:${m}:${sec.padStart(2, '0')}.${cs.padEnd(3, '0')}`;
}

export function convertSrtToVtt(srtText: string): string {
  const normalized = srtText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  const blocks = normalized.split(/\n\n+/);
  const cues: string[] = ['WEBVTT\n'];

  for (const block of blocks) {
    const lines = block.split('\n').filter((l) => l.trim().length > 0);
    if (lines.length === 0) continue;
    let timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) continue;

    const [startRaw, endRaw] = lines[timeLineIdx].split('-->');
    if (!startRaw || !endRaw) continue;
    const textLines = lines.slice(timeLineIdx + 1).join('\n');
    cues.push(`${srtTimeToVtt(startRaw)} --> ${srtTimeToVtt(endRaw)}\n${textLines}\n`);
  }
  return cues.join('\n');
}

export function convertAssToVtt(assText: string): string {
  const lines = assText.replace(/\r\n/g, '\n').split('\n');
  const cues: string[] = ['WEBVTT\n'];
  let formatFields: string[] = ['Layer', 'Start', 'End', 'Style', 'Name', 'MarginL', 'MarginR', 'MarginV', 'Effect', 'Text'];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('Format:') && line.includes('Start') && line.includes('End')) {
      formatFields = line
        .slice('Format:'.length)
        .split(',')
        .map((s) => s.trim());
    } else if (line.startsWith('Dialogue:')) {
      const payload = line.slice('Dialogue:'.length).trim();
      const parts = payload.split(',');
      const startIdx = formatFields.indexOf('Start');
      const endIdx = formatFields.indexOf('End');
      const textIdx = formatFields.indexOf('Text');
      if (startIdx === -1 || endIdx === -1 || textIdx === -1 || parts.length <= textIdx) continue;

      const start = assTimeToVtt(parts[startIdx]);
      const end = assTimeToVtt(parts[endIdx]);
      const rawText = parts.slice(textIdx).join(',');
      const cleanText = rawText
        .replace(/\{[^}]*\}/g, '')
        .replace(/\\N/gi, '\n')
        .replace(/\\n/gi, '\n')
        .replace(/\\h/g, ' ');
      cues.push(`${start} --> ${end}\n${cleanText}\n`);
    }
  }
  return cues.join('\n');
}

export async function parseSubtitleFile(file: File): Promise<DetectedSubtitleTrack> {
  const rawText = await file.text();
  const ext = file.name.split('.').pop()?.toLowerCase();
  let format: DetectedSubtitleTrack['format'] = 'VTT';
  let vttContent = rawText;

  if (ext === 'srt') {
    format = 'SRT';
    vttContent = convertSrtToVtt(rawText);
  } else if (ext === 'ass' || ext === 'ssa') {
    format = ext === 'ass' ? 'ASS' : 'SSA';
    vttContent = convertAssToVtt(rawText);
  } else if (!rawText.trimStart().startsWith('WEBVTT')) {
    format = 'SRT';
    vttContent = convertSrtToVtt(rawText);
  }

  const blob = new Blob([vttContent], { type: 'text/vtt' });
  const vttObjectUrl = URL.createObjectURL(blob);

  return {
    id: `sub-${Date.now()}-${file.name}`,
    label: file.name,
    format,
    vttObjectUrl,
    isSelected: true,
  };
}
