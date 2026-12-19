import type { SerializedShortPart } from '../types/engine';

export interface TimedCaptionCue {
  index: number;
  text: string;
  startSec: number;
  endSec: number;
}

/**
 * Splits a spoken Short script + cliffhanger bridge into readable 4–6 word kinetic
 * caption cues evenly distributed across the actual audio duration.
 */
export function buildTimedCaptionCues(
  spokenScript: string,
  cliffhangerBridge: string,
  totalDurationSec: number
): TimedCaptionCue[] {
  const safeDuration = Math.max(4, Number(totalDurationSec) || 12);
  const fullText = `${spokenScript.trim()} ${cliffhangerBridge.trim()}`
    .replace(/\s+/g, ' ')
    .trim();
  if (!fullText) return [];

  const words = fullText.split(' ');
  const chunks: string[] = [];
  const wordsPerCue = 5;

  for (let i = 0; i < words.length; i += wordsPerCue) {
    chunks.push(words.slice(i, i + wordsPerCue).join(' '));
  }

  const totalWords = words.length || 1;
  let cursor = 0;
  return chunks.map((chunk, index) => {
    const chunkWordCount = chunk.split(' ').length;
    const share = (chunkWordCount / totalWords) * safeDuration;
    const startSec = Number(cursor.toFixed(2));
    cursor += share;
    const endSec = Number(Math.min(safeDuration, cursor).toFixed(2));
    return { index, text: chunk, startSec, endSec };
  });
}

/**
 * Draws a single 9:16 editorial vertical frame (540x960 preview / 720x1280 export)
 * in the dark architectural documentary aesthetic of The Empathic Detective.
 */
export function drawEditorialShortFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: {
    part: SerializedShortPart;
    seriesArcTitle: string;
    mechanism: string;
    currentSec: number;
    totalDurationSec: number;
    cues: TimedCaptionCue[];
    audioEnergy?: number; // 0..1 amplitude from AnalyserNode
    companionGameActive?: boolean;
  }
) {
  const {
    part,
    seriesArcTitle,
    mechanism,
    currentSec,
    totalDurationSec,
    cues,
    audioEnergy = 0.25,
    companionGameActive = false,
  } = options;
  const progress = Math.min(1, Math.max(0, currentSec / Math.max(0.1, totalDurationSec)));

  // 1. Deep dark slate ground
  ctx.fillStyle = '#0B0F15';
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle slow Ken Burns warm tungsten glow drift
  const glowX = width * (0.5 + Math.sin(progress * Math.PI * 1.2) * 0.14);
  const glowY = height * (0.28 + Math.cos(progress * Math.PI * 0.8) * 0.06);
  const grad = ctx.createRadialGradient(glowX, glowY, 12, glowX, glowY, width * 0.85);
  grad.addColorStop(0, 'rgba(217, 119, 6, 0.22)');
  grad.addColorStop(0.5, 'rgba(30, 41, 59, 0.14)');
  grad.addColorStop(1, 'rgba(11, 15, 21, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 3. Subtle architectural frame hairlines
  const pad = Math.round(width * 0.075);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  // 4. Top header metadata (Part Code + Series Arc)
  ctx.fillStyle = '#F59E0B';
  ctx.font = `600 ${Math.round(width * 0.032)}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.fillText(`${part.partCode} · THE EMPATHIC DETECTIVE`, pad + 18, pad + 38);

  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 ${Math.round(width * 0.026)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(seriesArcTitle.slice(0, 44), pad + 18, pad + 66);

  // 5. Bold Editorial Headline (upper-middle band)
  ctx.fillStyle = '#EDF2F7';
  ctx.font = `700 ${Math.round(width * 0.072)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  const headlineWords = part.captionHeadline.toUpperCase().split(' ');
  const headlineLines: string[] = [];
  let lineBuf = '';
  for (const w of headlineWords) {
    const test = lineBuf ? `${lineBuf} ${w}` : w;
    if (ctx.measureText(test).width > width - pad * 3 && lineBuf) {
      headlineLines.push(lineBuf);
      lineBuf = w;
    } else {
      lineBuf = test;
    }
  }
  if (lineBuf) headlineLines.push(lineBuf);

  const headlineTop = height * 0.25;
  headlineLines.slice(0, 3).forEach((ln, idx) => {
    ctx.fillText(ln, width / 2, headlineTop + idx * Math.round(width * 0.088));
  });

  // Amber rule below headline
  const ruleY = headlineTop + headlineLines.slice(0, 3).length * Math.round(width * 0.088) + 10;
  ctx.fillStyle = '#D97706';
  ctx.fillRect(width / 2 - 36, ruleY, 72, 3);

  // Mechanism subtitle
  ctx.fillStyle = '#9AA5B1';
  ctx.font = `500 ${Math.round(width * 0.028)}px "IBM Plex Mono", monospace`;
  ctx.fillText(mechanism.slice(0, 42), width / 2, ruleY + 34);

  // 6. Live Voice Waveform Bars (center visual anchor)
  const barCount = 24;
  const waveWidth = width - pad * 3.4;
  const startX = (width - waveWidth) / 2;
  const waveCenterY = height * 0.51;
  const barGap = waveWidth / barCount;

  for (let i = 0; i < barCount; i += 1) {
    const phase = Math.sin(currentSec * 5.2 + i * 0.65) * 0.5 + 0.5;
    const envelope = Math.sin((i / (barCount - 1)) * Math.PI);
    const barH = Math.max(8, (14 + phase * 62 * (0.45 + audioEnergy)) * envelope);
    ctx.fillStyle = i % 3 === 0 ? '#F59E0B' : 'rgba(237, 242, 247, 0.42)';
    ctx.fillRect(startX + i * barGap, waveCenterY - barH / 2, Math.max(3, barGap * 0.42), barH);
  }

  // 7. Kinetic Synced Caption Card (lower third)
  const activeCue =
    cues.find((c) => currentSec >= c.startSec && currentSec <= c.endSec) ??
    cues[cues.length - 1];

  const isEnding = progress > 0.86;
  const captionText = isEnding ? part.cliffhangerBridge : activeCue?.text ?? part.title;

  const boxY = height * 0.65;
  const boxH = height * 0.16;
  ctx.fillStyle = 'rgba(22, 27, 34, 0.88)';
  ctx.fillRect(pad + 14, boxY, width - (pad + 14) * 2, boxH);
  ctx.strokeStyle = isEnding ? 'rgba(52, 211, 153, 0.55)' : 'rgba(245, 158, 11, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad + 14, boxY, width - (pad + 14) * 2, boxH);

  ctx.fillStyle = isEnding ? '#34D399' : '#EDF2F7';
  ctx.font = `600 ${Math.round(width * 0.046)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';

  // Wrap caption into up to 3 clean lines
  const capWords = captionText.split(' ');
  const capLines: string[] = [];
  let capBuf = '';
  const maxCapW = width - (pad + 36) * 2;
  for (const w of capWords) {
    const test = capBuf ? `${capBuf} ${w}` : w;
    if (ctx.measureText(test).width > maxCapW && capBuf) {
      capLines.push(capBuf);
      capBuf = w;
    } else {
      capBuf = test;
    }
  }
  if (capBuf) capLines.push(capBuf);

  const lineStep = Math.round(width * 0.058);
  const textStartY = boxY + boxH / 2 - ((Math.min(3, capLines.length) - 1) * lineStep) / 2 + 6;
  capLines.slice(0, 3).forEach((ln, idx) => {
    ctx.fillText(ln, width / 2, textStartY + idx * lineStep);
  });

  // 7b. Optional Companion Game CTA footer during ending cliffhanger card
  if (isEnding && companionGameActive) {
    ctx.fillStyle = '#F59E0B';
    ctx.font = `600 ${Math.round(width * 0.026)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('PLAY THE INTERACTIVE GAME · LINK IN DESCRIPTION', width / 2, boxY + boxH + 28);
  }

  // 8. Bottom Progress Bar & Timestamp
  const progY = height - pad - 24;
  const progW = width - (pad + 18) * 2;
  ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.fillRect(pad + 18, progY, progW, 4);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(pad + 18, progY, progW * progress, 4);

  ctx.fillStyle = '#8B949E';
  ctx.font = `500 ${Math.round(width * 0.025)}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'right';
  ctx.fillText(
    `${Math.floor(currentSec)}s / ${Math.round(totalDurationSec)}s`,
    width - pad - 18,
    progY - 10
  );
}

/**
 * Renders a real downloadable 9:16 vertical WebM video in-browser by combining
 * Canvas 2D editorial frames with a real Gemini TTS WAV audio data URL.
 */
export async function renderShortVideoWebm(options: {
  part: SerializedShortPart;
  seriesArcTitle: string;
  mechanism: string;
  audioDataUrl: string;
  companionGameActive?: boolean;
  onProgress?: (pct: number) => void;
}): Promise<{ videoUrl: string; videoBlob: Blob; durationSec: number; mimeType: string }> {
  const { part, seriesArcTitle, mechanism, audioDataUrl, companionGameActive = false, onProgress } =
    options;

  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('This browser does not support in-browser video recording (MediaRecorder).');
  }

  // Decode WAV data URL into an AudioBuffer so we know exact audio length + waveform energy
  const audioRes = await fetch(audioDataUrl);
  const arrayBuffer = await audioRes.arrayBuffer();
  const audioCtx = new AudioContext();
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  const durationSec = Math.max(3, audioBuffer.duration);

  const canvas = document.createElement('canvas');
  canvas.width = 540;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    await audioCtx.close();
    throw new Error('Could not acquire 2D canvas context for video rendering.');
  }

  const cues = buildTimedCaptionCues(part.spokenScript, part.cliffhangerBridge, durationSec);

  const dest = audioCtx.createMediaStreamDestination();
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 128;
  const freqData = new Uint8Array(analyser.frequencyBinCount);

  const source = audioCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(analyser);
  analyser.connect(dest);

  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const preferredMime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : '';

  const recorder = new MediaRecorder(
    combinedStream,
    preferredMime ? { mimeType: preferredMime, videoBitsPerSecond: 2_200_000 } : undefined
  );
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise((resolve, reject) => {
    let rafId = 0;
    const startMs = performance.now();

    recorder.onerror = () => {
      cancelAnimationFrame(rafId);
      void audioCtx.close();
      reject(new Error('Video recording failed inside MediaRecorder.'));
    };

    recorder.onstop = () => {
      cancelAnimationFrame(rafId);
      const mimeType = recorder.mimeType || 'video/webm';
      const videoBlob = new Blob(chunks, { type: mimeType });
      const videoUrl = URL.createObjectURL(videoBlob);
      void audioCtx.close();
      onProgress?.(100);
      resolve({ videoUrl, videoBlob, durationSec, mimeType });
    };

    const tick = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      analyser.getByteFrequencyData(freqData);
      const avg = freqData.reduce((a, b) => a + b, 0) / Math.max(1, freqData.length);
      const audioEnergy = Math.min(1, avg / 140);

      drawEditorialShortFrame(ctx, canvas.width, canvas.height, {
        part,
        seriesArcTitle,
        mechanism,
        currentSec: Math.min(durationSec, elapsedSec),
        totalDurationSec: durationSec,
        cues,
        audioEnergy,
        companionGameActive,
      });

      onProgress?.(Math.min(99, Math.round((elapsedSec / durationSec) * 100)));

      if (elapsedSec < durationSec + 0.15) {
        rafId = requestAnimationFrame(tick);
      } else if (recorder.state === 'recording') {
        recorder.stop();
      }
    };

    recorder.start(250);
    source.start(0);
    rafId = requestAnimationFrame(tick);
  });
}
