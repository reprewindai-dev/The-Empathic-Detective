import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, Film, Loader2, Upload, X } from 'lucide-react';
import type {
  CompanionGameConfig,
  SerializedShortPart,
  YouTubeChannelSummary,
  YouTubeUploadRecord,
} from '../types/engine';
import {
  buildTimedCaptionCues,
  drawEditorialShortFrame,
  renderShortVideoWebm,
} from '../utils/videoRenderer';
import { uploadVideoToYouTube } from '../utils/youtubeApi';
import { GoogleSignInButton } from './GoogleSignInButton';

interface ShortVideoStudioProps {
  part: SerializedShortPart;
  seriesArcTitle: string;
  mechanism: string;
  existingAudioUrl?: string;
  onEnsureAudio: () => Promise<string>;
  youtubeAccessToken: string | null;
  youtubeChannel: YouTubeChannelSummary | null;
  youtubeAuthLoading: boolean;
  youtubeAuthError: string;
  onConnectYouTube: () => void;
  onUploaded: (record: YouTubeUploadRecord) => void;
  companionGame?: CompanionGameConfig;
}

export function ShortVideoStudio({
  part,
  seriesArcTitle,
  mechanism,
  existingAudioUrl,
  onEnsureAudio,
  youtubeAccessToken,
  youtubeChannel,
  youtubeAuthLoading,
  youtubeAuthError,
  onConnectYouTube,
  onUploaded,
  companionGame,
}: ShortVideoStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewSec, setPreviewSec] = useState(4);
  const [isRendering, setIsRendering] = useState(false);
  const [renderPct, setRenderPct] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [renderedDurationSec, setRenderedDurationSec] = useState<number>(part.targetDurationSec);
  const [videoError, setVideoError] = useState<string>('');

  // Explicit YouTube Upload Confirmation Modal State
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState(
    `${part.partCode} · ${part.title} #Shorts`.slice(0, 100)
  );
  const [privacyStatus, setPrivacyStatus] = useState<'private' | 'unlisted'>('private');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadRecord, setUploadRecord] = useState<YouTubeUploadRecord | null>(null);

  const cues = useMemo(
    () => buildTimedCaptionCues(part.spokenScript, part.cliffhangerBridge, part.targetDurationSec),
    [part.spokenScript, part.cliffhangerBridge, part.targetDurationSec]
  );

  // Clean up object URL when unmounting or re-rendering
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  // Close confirmation dialog on Escape
  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isUploading) {
        setConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmOpen, isUploading]);

  const companionGameActive = Boolean(companionGame?.enabled && companionGame.playUrl.trim());

  // Draw live 9:16 frame preview whenever scrubber or part changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawEditorialShortFrame(ctx, canvas.width, canvas.height, {
      part,
      seriesArcTitle,
      mechanism,
      currentSec: previewSec,
      totalDurationSec: part.targetDurationSec,
      cues,
      audioEnergy: 0.42,
      companionGameActive,
    });
  }, [part, seriesArcTitle, mechanism, previewSec, cues, companionGameActive]);

  const handleRenderVideo = async () => {
    setVideoError('');
    setIsRendering(true);
    setRenderPct(5);
    try {
      const audioDataUrl = existingAudioUrl || (await onEnsureAudio());
      setRenderPct(15);
      const rendered = await renderShortVideoWebm({
        part,
        seriesArcTitle,
        mechanism,
        audioDataUrl,
        companionGameActive,
        onProgress: (pct) => setRenderPct(Math.max(15, pct)),
      });
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      setVideoUrl(rendered.videoUrl);
      setVideoBlob(rendered.videoBlob);
      setRenderedDurationSec(Math.round(rendered.durationSec));
      setUploadRecord(null);
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Unable to render 9:16 video.');
    } finally {
      setIsRendering(false);
    }
  };

  const handleDownloadVideo = () => {
    if (!videoUrl) return;
    const a = document.createElement('a');
    a.href = videoUrl;
    a.download = `${part.partCode.replace(/[·/]/g, '-')}-short.webm`;
    a.click();
  };

  const handleConfirmYouTubeUpload = async () => {
    if (!youtubeAccessToken || !videoBlob) return;
    setUploadError('');
    setIsUploading(true);
    try {
      const record = await uploadVideoToYouTube(youtubeAccessToken, {
        videoBlob,
        part,
        seriesArcTitle,
        mechanism,
        customTitle: uploadTitle,
        privacyStatus,
        companionGame,
      });
      setUploadRecord(record);
      setConfirmOpen(false);
      onUploaded(record);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'YouTube upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const fileSizeLabel = videoBlob
    ? videoBlob.size >= 1024 * 1024
      ? `${(videoBlob.size / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.max(1, Math.round(videoBlob.size / 1024))} KB`
    : 'Not rendered yet';

  return (
    <div
      data-testid={`video-studio-${part.partNumber}`}
      className="mt-4 rounded-md border border-[#2A313C] bg-[#161B22] p-4"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        {/* Live 9:16 Canvas Preview */}
        <div className="shrink-0">
          <canvas
            ref={canvasRef}
            width={540}
            height={960}
            className="h-[320px] w-[180px] rounded-md border border-[#2A313C] bg-[#0B0F15] object-cover"
          />
        </div>

        {/* Scrubber + Real WebM Render + YouTube Direct Upload */}
        <div className="flex-1 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-[#EDF2F7]">
                Low-Cost 9:16 Vertical Video Renderer ($0 GPU)
              </p>
              <p className="mt-0.5 text-[#9AA5B1]">
                Muxes live Gemini TTS narration + synced kinetic captions + waveform into a playable vertical video.
              </p>
            </div>
            <span className="font-mono text-[11px] text-[#F59E0B]">540×960 · 30fps</span>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-[#9AA5B1]">
              <label htmlFor={`scrub-${part.partNumber}`}>Frame Preview Scrubber</label>
              <span className="font-mono tabular-nums text-[#EDF2F7]">
                {previewSec}s / {part.targetDurationSec}s
              </span>
            </div>
            <input
              id={`scrub-${part.partNumber}`}
              type="range"
              min={0}
              max={part.targetDurationSec}
              value={previewSec}
              onChange={(e) => setPreviewSec(Number(e.target.value))}
              className="mt-1 h-1.5 w-full cursor-pointer accent-[#D97706]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void handleRenderVideo()}
              disabled={isRendering}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#D97706] px-3.5 py-2 text-xs font-semibold text-[#0D1117] hover:bg-[#F59E0B] disabled:opacity-60"
            >
              {isRendering ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Film className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {isRendering ? `Rendering Video (${renderPct}%)...` : 'Render 9:16 Video (.webm)'}
              </span>
            </button>

            {videoUrl && (
              <button
                type="button"
                onClick={handleDownloadVideo}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#10B981]/50 bg-[#10B981]/12 px-3 py-2 text-xs font-semibold text-[#34D399] hover:bg-[#10B981]/20"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download .webm</span>
              </button>
            )}

            {youtubeAccessToken && videoBlob && (
              <button
                type="button"
                onClick={() => {
                  setUploadError('');
                  setConfirmOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#F59E0B]/60 bg-[#D97706]/15 px-3 py-2 text-xs font-semibold text-[#F59E0B] hover:bg-[#D97706]/25"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload to YouTube (Private)</span>
              </button>
            )}
          </div>

          {videoError && (
            <p role="alert" className="text-[#FDA4AF]">
              {videoError}
            </p>
          )}

          {videoUrl && (
            <div className="pt-2">
              <video
                controls
                src={videoUrl}
                className="max-h-[260px] rounded-md border border-[#2A313C] bg-[#0B0F15]"
              />
            </div>
          )}

          {/* Direct YouTube Channel Upload Bridge */}
          <div className="rounded-md border border-[#2A313C] bg-[#0D1117] p-3">
            {!youtubeAccessToken ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-[#EDF2F7]">Direct YouTube Upload</p>
                  <p className="mt-0.5 text-[11px] text-[#9AA5B1]">
                    Sign in with Google to upload rendered 9:16 Shorts directly to your channel as Private drafts (with confirmation before every upload).
                  </p>
                </div>
                <div className="shrink-0">
                  <GoogleSignInButton
                    onClick={onConnectYouTube}
                    loading={youtubeAuthLoading}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#EDF2F7]">
                    YouTube Channel Ready:{' '}
                    <span className="text-[#34D399]">
                      {youtubeChannel?.title ?? 'Connected Account'}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#9AA5B1]">
                    {videoBlob
                      ? `Rendered clip ready (${renderedDurationSec}s · ${fileSizeLabel}). Click "Upload to YouTube (Private)" above to review and confirm.`
                      : 'Render the 9:16 video above first to unlock direct Private upload to your channel.'}
                  </p>
                </div>
              </div>
            )}

            {youtubeAuthError && (
              <p role="alert" className="mt-2 text-[11px] text-[#FDA4AF]">
                {youtubeAuthError}
              </p>
            )}

            {uploadRecord && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#2A313C] pt-2.5 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#34D399]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Uploaded as {uploadRecord.privacyStatus} · ID {uploadRecord.videoId}
                </span>
                <div className="flex items-center gap-3">
                  <a
                    href={uploadRecord.studioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#F59E0B] hover:underline"
                  >
                    <span>Open in YouTube Studio</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <a
                    href={uploadRecord.watchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#CBD5E1] hover:underline"
                  >
                    <span>Watch Link</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mandatory Explicit Confirmation Dialog before YouTube Upload */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`yt-upload-dialog-title-${part.partNumber}`}
        >
          <div className="w-full max-w-md rounded-lg border border-[#2A313C] bg-[#161B22] p-6 text-xs shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#2A313C] pb-3">
              <div>
                <p className="font-mono text-[11px] text-[#F59E0B]">CONFIRM YOUTUBE UPLOAD</p>
                <h3
                  id={`yt-upload-dialog-title-${part.partNumber}`}
                  className="mt-1 text-base font-bold text-[#EDF2F7]"
                >
                  Upload Rendered 9:16 Short?
                </h3>
              </div>
              <button
                type="button"
                disabled={isUploading}
                onClick={() => setConfirmOpen(false)}
                aria-label="Cancel YouTube upload"
                className="rounded p-1 text-[#8B949E] hover:text-[#EDF2F7] disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div className="rounded-md border border-[#2A313C] bg-[#0D1117] px-3.5 py-2.5">
                <p className="text-[#9AA5B1]">Target Channel</p>
                <p className="mt-0.5 font-semibold text-[#EDF2F7]">
                  {youtubeChannel?.title ?? 'Connected YouTube Channel'}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#9AA5B1]">
                  Asset: {part.partCode} · 540×960 WebM · {renderedDurationSec}s · {fileSizeLabel}
                </p>
                {companionGameActive && (
                  <p className="mt-1 text-[11px] text-[#34D399]">
                    Includes Play &amp; Remix Pillowfort game links in video description.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`yt-title-${part.partNumber}`}
                  className="block font-medium text-[#CBD5E1]"
                >
                  YouTube Video Title (max 100 chars)
                </label>
                <input
                  id={`yt-title-${part.partNumber}`}
                  type="text"
                  maxLength={100}
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2 text-xs text-[#EDF2F7] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={`yt-privacy-${part.partNumber}`}
                  className="block font-medium text-[#CBD5E1]"
                >
                  Visibility Status
                </label>
                <select
                  id={`yt-privacy-${part.partNumber}`}
                  value={privacyStatus}
                  onChange={(e) => setPrivacyStatus(e.target.value as 'private' | 'unlisted')}
                  className="mt-1.5 w-full rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2 text-xs text-[#EDF2F7] focus:border-[#F59E0B] focus:outline-none"
                >
                  <option value="private">Private (Recommended — review in YouTube Studio first)</option>
                  <option value="unlisted">Unlisted (Shareable by link only)</option>
                </select>
              </div>

              {uploadError && (
                <p role="alert" className="text-[#FDA4AF]">
                  {uploadError}
                </p>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#2A313C] pt-4">
              <button
                type="button"
                disabled={isUploading}
                onClick={() => setConfirmOpen(false)}
                className="rounded-md border border-[#2A313C] bg-[#0D1117] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:border-[#8B949E] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUploading || uploadTitle.trim().length === 0}
                onClick={() => void handleConfirmYouTubeUpload()}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#D97706] px-4 py-2 text-xs font-semibold text-[#0D1117] hover:bg-[#F59E0B] disabled:opacity-60"
              >
                {isUploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isUploading ? 'Uploading to YouTube...' : 'Confirm & Upload'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
