import type {
  CompanionGameConfig,
  SerializedShortPart,
  TelemetrySnapshot,
  YouTubeChannelSummary,
  YouTubeUploadRecord,
} from '../types/engine';

export interface YouTubeAnalyticsReportInput {
  columnHeaders?: Array<{ name?: string }>;
  rows?: unknown[][];
}

export interface YouTubeAnalyticsSyncResult {
  snapshot: TelemetrySnapshot;
  periodDays: number;
  rawViews: number;
  avgViewDurationSec: number;
  avgViewPct: number;
  hasLiveRows: boolean;
}

/**
 * Pure mapper converting a YouTube Analytics API v2 report row into Rewind Engine's
 * TelemetrySnapshot schema. Keeps operator baselines for metrics not exposed in the core
 * channel report (impressions CTR, returning viewers %, Part 1->2 series return %).
 */
export function mapYouTubeAnalyticsToTelemetry(params: {
  report: YouTubeAnalyticsReportInput;
  cycleNumber: number;
  periodDays: number;
  baseline: TelemetrySnapshot;
}): YouTubeAnalyticsSyncResult {
  const { report, cycleNumber, periodDays, baseline } = params;
  const headers = Array.isArray(report.columnHeaders)
    ? report.columnHeaders.map((h) => String(h.name ?? ''))
    : [];
  const firstRow = Array.isArray(report.rows) && report.rows.length > 0 ? report.rows[0] : null;

  const getMetric = (name: string): number | null => {
    if (!firstRow) return null;
    const idx = headers.indexOf(name);
    if (idx < 0 || idx >= firstRow.length) return null;
    const val = Number(firstRow[idx]);
    return Number.isFinite(val) ? val : null;
  };

  const rawViews = Math.max(0, Math.round(getMetric('views') ?? 0));
  const avgViewDurationSec = Math.max(0, Math.round(getMetric('averageViewDuration') ?? 0));
  const avgViewPct = Math.max(
    0,
    Math.min(100, Number((getMetric('averageViewPercentage') ?? 0).toFixed(1)))
  );
  const comments = Math.max(0, Math.round(getMetric('comments') ?? 0));
  const subscribersGained = Math.max(0, Math.round(getMetric('subscribersGained') ?? 0));

  const hasLiveRows = Boolean(firstRow && rawViews > 0);
  const safeDays = Math.max(1, periodDays);
  const views24h = hasLiveRows ? Math.max(1, Math.round(rawViews / safeDays)) : baseline.views24h;

  const commentRatePct = hasLiveRows
    ? Number(((comments / rawViews) * 100).toFixed(2))
    : baseline.commentRatePct;
  const subConversionPct = hasLiveRows
    ? Number(((subscribersGained / rawViews) * 100).toFixed(2))
    : baseline.subConversionPct;

  const snapshot: TelemetrySnapshot = {
    cycleNumber,
    recordedAt: new Date().toISOString(),
    watchTimePct: hasLiveRows && avgViewPct > 0 ? Math.round(avgViewPct) : baseline.watchTimePct,
    ctrPct: baseline.ctrPct,
    returningViewerPct: baseline.returningViewerPct,
    commentRatePct,
    subConversionPct,
    views24h,
    shortRetentionSec:
      hasLiveRows && avgViewDurationSec > 0
        ? Math.min(60, avgViewDurationSec)
        : baseline.shortRetentionSec,
    seriesCompletionPct: baseline.seriesCompletionPct,
    source: 'youtube-live',
  };

  return {
    snapshot,
    periodDays: safeDays,
    rawViews,
    avgViewDurationSec,
    avgViewPct,
    hasLiveRows,
  };
}

/**
 * Builds YouTube Data API v3 upload snippet + status metadata for a serialized Short.
 * Always defaults privacyStatus to 'private' unless explicitly chosen otherwise.
 */
export function buildYouTubeUploadMetadata(params: {
  part: SerializedShortPart;
  seriesArcTitle: string;
  mechanism: string;
  customTitle?: string;
  privacyStatus?: 'private' | 'unlisted' | 'public';
  companionGame?: CompanionGameConfig;
}) {
  const {
    part,
    seriesArcTitle,
    mechanism,
    customTitle,
    privacyStatus = 'private',
    companionGame,
  } = params;
  const rawTitle = (customTitle?.trim() || `${part.partCode} · ${part.title} #Shorts`).replace(
    /\s+/g,
    ' '
  );
  const title = rawTitle.length > 100 ? `${rawTitle.slice(0, 97).trim()}...` : rawTitle;

  const gameLines: string[] = [];
  if (companionGame?.enabled && (companionGame.playUrl.trim() || companionGame.remixUrl.trim())) {
    gameLines.push('');
    gameLines.push(companionGame.ctaLine.trim() || 'Play the interactive companion game:');
    if (companionGame.playUrl.trim()) {
      gameLines.push(`Play: ${companionGame.playUrl.trim()}`);
    }
    if (companionGame.remixUrl.trim()) {
      gameLines.push(`Remix / Details: ${companionGame.remixUrl.trim()}`);
    }
  }

  const description = [
    `${part.title} (${part.partCode})`,
    '',
    part.cliffhangerBridge,
    ...gameLines,
    '',
    `Series Arc: ${seriesArcTitle}`,
    `Psychological Mechanism: ${mechanism}`,
    '',
    'Published via Rewind Engine · The Empathic Detective (Victim-Dignity & Zero-Gore Ethics Enforced).',
    '#Shorts #BehavioralPsychology #TheEmpathicDetective',
  ].join('\n');

  return {
    snippet: {
      title,
      description,
      tags: ['Shorts', 'Behavioral Psychology', 'The Empathic Detective', mechanism.slice(0, 40)],
      categoryId: '27', // Education
    },
    status: {
      privacyStatus,
      selfDeclaredMadeForKids: false,
    },
  };
}

function formatDateYmd(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function parseGoogleError(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json();
    const message = body?.error?.message;
    if (typeof message === 'string' && message.trim().length > 0) {
      return message;
    }
  } catch {
    // Ignore non-JSON body
  }
  return `${fallback} (HTTP ${response.status})`;
}

export async function fetchMyYouTubeChannel(accessToken: string): Promise<YouTubeChannelSummary> {
  const url =
    'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true';
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(await parseGoogleError(res, 'Unable to load your YouTube channel'));
  }

  const data = await res.json();
  const item = Array.isArray(data.items) ? data.items[0] : null;
  if (!item) {
    throw new Error(
      'No YouTube channel was found on this Google account. Create a YouTube channel first, then reconnect.'
    );
  }

  return {
    id: String(item.id ?? ''),
    title: String(item.snippet?.title ?? 'Connected YouTube Channel'),
    customUrl: String(item.snippet?.customUrl ?? ''),
    thumbnailUrl: String(
      item.snippet?.thumbnails?.default?.url ?? item.snippet?.thumbnails?.medium?.url ?? ''
    ),
    subscriberCount: Number(item.statistics?.subscriberCount ?? 0) || 0,
    viewCount: Number(item.statistics?.viewCount ?? 0) || 0,
    videoCount: Number(item.statistics?.videoCount ?? 0) || 0,
  };
}

export async function fetchYouTubeAnalyticsSnapshot(
  accessToken: string,
  options: {
    cycleNumber: number;
    baseline: TelemetrySnapshot;
    periodDays?: number;
  }
): Promise<YouTubeAnalyticsSyncResult> {
  const periodDays = options.periodDays ?? 7;
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - periodDays * 24 * 60 * 60 * 1000);

  const query = new URLSearchParams({
    ids: 'channel==MINE',
    startDate: formatDateYmd(startDate),
    endDate: formatDateYmd(endDate),
    metrics:
      'views,averageViewDuration,averageViewPercentage,comments,subscribersGained,estimatedMinutesWatched',
  });

  const url = `https://youtubeanalytics.googleapis.com/v2/reports?${query.toString()}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(await parseGoogleError(res, 'Unable to pull YouTube Analytics report'));
  }

  const report = (await res.json()) as YouTubeAnalyticsReportInput;
  return mapYouTubeAnalyticsToTelemetry({
    report,
    cycleNumber: options.cycleNumber,
    periodDays,
    baseline: options.baseline,
  });
}

export async function uploadVideoToYouTube(
  accessToken: string,
  options: {
    videoBlob: Blob;
    part: SerializedShortPart;
    seriesArcTitle: string;
    mechanism: string;
    customTitle?: string;
    privacyStatus: 'private' | 'unlisted' | 'public';
    companionGame?: CompanionGameConfig;
  }
): Promise<YouTubeUploadRecord> {
  const metadata = buildYouTubeUploadMetadata({
    part: options.part,
    seriesArcTitle: options.seriesArcTitle,
    mechanism: options.mechanism,
    customTitle: options.customTitle,
    privacyStatus: options.privacyStatus,
    companionGame: options.companionGame,
  });

  const boundary = `rewind_engine_yt_${Date.now().toString(36)}`;
  const delimiter = `--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;
  const videoMime = options.videoBlob.type || 'video/webm';

  const multipartBody = new Blob(
    [
      delimiter,
      'Content-Type: application/json; charset=UTF-8\r\n\r\n',
      JSON.stringify(metadata),
      '\r\n',
      delimiter,
      `Content-Type: ${videoMime}\r\n\r\n`,
      options.videoBlob,
      closeDelimiter,
    ],
    { type: `multipart/related; boundary=${boundary}` }
  );

  const url =
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (!res.ok) {
    throw new Error(await parseGoogleError(res, 'YouTube video upload failed'));
  }

  const uploaded = await res.json();
  const videoId = String(uploaded.id ?? '');
  if (!videoId) {
    throw new Error('YouTube accepted the upload but did not return a video ID.');
  }

  return {
    videoId,
    title: metadata.snippet.title,
    privacyStatus: options.privacyStatus,
    uploadedAt: new Date().toISOString(),
    studioUrl: `https://studio.youtube.com/video/${videoId}/edit`,
    watchUrl: `https://youtu.be/${videoId}`,
  };
}
