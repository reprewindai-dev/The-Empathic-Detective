import type {
  AutonomousOutputPackage,
  CompanionGameConfig,
  PodcastDialogueTurn,
} from '../types/engine';

export interface PodcastShowMeta {
  title: string;
  description: string;
  siteUrl: string;
  audioBaseUrl: string;
  author: string;
  category: string;
}

export const DEFAULT_PODCAST_SHOW_META: PodcastShowMeta = {
  title: 'The Empathic Detective',
  description:
    'We explore the mind behind the mystery, not the gore behind the headline. Autonomous dual-host psychological analysis backed by serialized short-form series.',
  siteUrl: 'https://empathicdetective.example.com',
  audioBaseUrl: 'https://empathicdetective.example.com/audio',
  author: 'The Empathic Detective · REWINDAI-DEV',
  category: 'True Crime',
};

export function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Estimates spoken duration of a dual-host podcast script at ~140 WPM conversational cadence.
 */
export function estimateDialogueDurationSec(turns: PodcastDialogueTurn[]): number {
  const words = turns.reduce((total, turn) => {
    const cleaned = turn.line.replace(/<[^>]+>|\|[^|]+\|/g, ' ').trim();
    if (!cleaned) return total;
    return total + cleaned.split(/\s+/).length;
  }, 0);
  if (words === 0) return 0;
  return Math.max(15, Math.round((words / 140) * 60));
}

export function formatDialogueTranscript(turns: PodcastDialogueTurn[]): string {
  return turns.map((t) => `${t.speaker.toUpperCase()}: ${t.line}`).join('\n\n');
}

/**
 * Generates an Apple Podcasts, Spotify, and YouTube Podcasts compatible RSS 2.0 XML feed
 * from autonomous queue packages that passed the 5-pillar ethics gate.
 */
export function buildPodcastRssXml(
  packages: AutonomousOutputPackage[],
  meta: PodcastShowMeta = DEFAULT_PODCAST_SHOW_META,
  companionGame?: CompanionGameConfig
): string {
  const eligible = packages.filter((p) => p.ethicsVerdict.passed);
  const itemsXml = eligible
    .map((pkg) => {
      const epSlug = `S${String(pkg.seasonNumber).padStart(2, '0')}E${String(
        pkg.episodeNumber
      ).padStart(2, '0')}`;
      const enclosureUrl = `${meta.audioBaseUrl.replace(/\/$/, '')}/${epSlug}-${pkg.id}.wav`;
      const pubDate = new Date(pkg.createdAt || Date.now()).toUTCString();
      const durationSec = Math.max(60, Math.round((pkg.podcastDurationMin || 10) * 60));
      const gameCta =
        companionGame?.enabled && companionGame.playUrl.trim()
          ? `Interactive Game (${companionGame.title}): Play ${companionGame.playUrl.trim()}${
              companionGame.remixUrl.trim() ? ` | Remix ${companionGame.remixUrl.trim()}` : ''
            }`
          : '';
      const summary = [
        `${pkg.seriesArcTitle} — Psychological Mechanism: ${pkg.psychologicalMechanism}.`,
        pkg.movements.emotionalHook,
        `Companion Series: ${pkg.serializedShorts.length} serialized ${pkg.targetShortDurationSec}s video parts.`,
        gameCta,
        `Discussion Prompt: ${pkg.pinnedQuestion}`,
      ]
        .filter(Boolean)
        .join(' ');

      return `    <item>
      <title>${escapeXml(`${epSlug}: ${pkg.title}`)}</title>
      <description>${escapeXml(summary)}</description>
      <guid isPermaLink="false">${escapeXml(`rewind-${pkg.id}`)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <enclosure url="${escapeXml(enclosureUrl)}" length="12480000" type="audio/wav" />
      <itunes:season>${pkg.seasonNumber}</itunes:season>
      <itunes:episode>${pkg.episodeNumber}</itunes:episode>
      <itunes:episodeType>full</itunes:episodeType>
      <itunes:duration>${durationSec}</itunes:duration>
      <itunes:explicit>false</itunes:explicit>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
  <channel>
    <title>${escapeXml(meta.title)}</title>
    <link>${escapeXml(meta.siteUrl)}</link>
    <language>en-us</language>
    <description>${escapeXml(meta.description)}</description>
    <itunes:author>${escapeXml(meta.author)}</itunes:author>
    <itunes:explicit>false</itunes:explicit>
    <itunes:category text="${escapeXml(meta.category)}" />
${itemsXml}
  </channel>
</rss>
`;
}
